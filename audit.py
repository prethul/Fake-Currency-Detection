from collections import defaultdict
from pathlib import Path
import numpy as np
import pandas as pd
from scan import DATA, CACHE

SEED = 42
CLASSES = ['Bangladesh_Real','Bangladesh_Fake','India_Real','India_Fake']
LABELS = {'real_notes': CLASSES[0], 'fake_notes': CLASSES[1],
          '500_dataset': CLASSES[2], '2000_dataset': CLASSES[2], 'Fake Notes': CLASSES[3]}
# Reviewed serial and frame matches, f1 through f6 in each denomination.
SOURCES = {'500':[3,2,1,2,1,3], '2000':[4,2,3,4,6,1]}
SPLITS = ['train','validation','test']

def identify(path):
    p = Path(path)
    if p.parts[0].lower() == 'jaaltaka' and len(p.parts)==4:
        return LABELS.get(p.parts[1], 'unverified'), p.parent.as_posix()
    if 'Features' not in path:
        for denom, mapping in SOURCES.items():
            if 'Fake Notes' in p.parts:
                for n, source in enumerate(mapping,1):
                    if p.stem == f'{denom}_f{n}':
                        return LABELS['Fake Notes'], f'{denom}_s{source}'
            elif p.parent.name == denom+'_dataset' and p.stem in {
                    f'{denom}_s{i}' for i in range(1,11 if denom=='500' else 10)}:
                return LABELS[p.parent.name], p.stem
    return 'unverified', path

def audit(distance=4):
    df = pd.read_csv(DATA/'scan.csv',keep_default_na=False,dtype={'phash':str,'sha256':str})
    df['dataset'] = df.path.str.split('/').str[0]
    df['label'], df['source'] = zip(*map(identify,df.path))
    df['country'] = np.where(df.dataset.str.lower()=='jaaltaka','Bangladesh','India')
    df['authenticity'] = df.label.str.split('_').str[-1]
    parent = list(range(len(df)))
    def find(i):
        while i != parent[i]:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i
    def union(i,j):
        parent[find(j)] = find(i)
    for key in ['sha256','source']:
        for value, ids in df.groupby(key).groups.items():
            if value:
                for i in ids[1:]:
                    union(ids[0],i)
    conflicts = df[df.label!='unverified'].groupby('sha256').label.nunique()
    df['conflict'] = df.sha256.isin(conflicts[conflicts>1].index)
    df['duplicate'] = df.sha256.duplicated()
    cache = np.load(CACHE,mmap_mode='r')
    pixels = cache[:,::4,::4].mean(-1,dtype='f').reshape(len(df),-1)
    pixels -= pixels.mean(1,keepdims=True)
    pixels /= np.maximum(np.linalg.norm(pixels,axis=1,keepdims=True),1e-6)
    notes = df[(df.dataset.str.lower()=='jaaltaka') & (df.error=='')].groupby('source').groups
    sets = np.array([list(ids) for ids in notes.values() if len(ids)==6],dtype=int)
    matches = []
    if len(sets):
        views = pixels[sets].reshape(len(sets),-1)
        similarity = views @ views.T / 6
        for i,j in zip(*np.where(np.triu(similarity,1)>.94)):
            a,b = sets[i,0],sets[j,0]
            union(a,b)
            matches.append((df.source[a],df.source[b],similarity[i,j],df.label[a]!=df.label[b]))
    pd.DataFrame(matches,columns=['source','other','correlation','conflict']).to_csv(DATA/'note_matches.csv',index=False)
    hashes, pairs = [], []
    for row in df[(df.error=='') & ~df.duplicate].itertuples():
        h = int(row.phash,16)
        for j, other in hashes:
            d = (h ^ other).bit_count()
            if d <= distance:
                corr = float(pixels[row.idx] @ pixels[j])
                linked = corr>.95 or row.source==df.source[j]
                if linked:
                    union(row.idx,j)
                pairs.append((row.path,df.path[j],d,corr,linked,row.label!=df.label[j]))
        hashes.append((row.idx,h))
    pd.DataFrame(pairs, columns=['path','other','distance','correlation','linked','different_labels']).to_csv(DATA/'near_review.csv',index=False)
    df['group'] = [find(i) for i in df.index]
    bd = df.country=='Bangladesh'
    df.loc[bd,'conflict'] |= df[bd].groupby('group').label.transform('nunique')>1
    df['original_label'] = df.label
    df.loc[df.conflict,['label','authenticity']] = 'unverified'
    df['eligible'] = (df.error=='') & ~df.duplicate & ~df.conflict & (df.label!='unverified')
    df[df.group.duplicated(False)].to_csv(DATA/'duplicate_groups.csv',index=False)
    df[(df.label=='unverified') | df.conflict | (df.error!='')].to_csv(DATA/'ambiguous_images.csv',index=False)
    df.to_csv(DATA/'dataset_manifest.csv',index=False)
    print(len(df),'files,',df.duplicate.sum(),'redundant,',len(pairs),'near pairs,',df.conflict.sum(),'conflicting,',df.error.ne('').sum(),'errors')
    print(df.groupby('label').eligible.agg(['size','sum']))
    return df

def split(df, seed=SEED):
    clean = df[df.eligible].copy()
    counts = pd.crosstab(clean.group,clean.label).reindex(columns=CLASSES,fill_value=0)
    print('Independent groups per class', (counts>0).sum().to_dict())
    if ((counts>0).sum()<3).any():
        raise ValueError('Insufficient groups. Collect additional independent notes before evaluation.')
    rng = np.random.default_rng(seed)
    targets = np.array([.7,.15,.15])[:,None]*counts.sum().to_numpy()
    sizes = counts.to_numpy()
    # Assign large groups first. Optimize normalized class errors globally.
    best = np.inf
    # Reserve one fake-bearing source per Indian denomination in each
    # holdout when possible. Derivatives of a single image count only once.
    reserved = {}
    for denom in SOURCES:
        groups = clean[(clean.label=='India_Fake') & clean.source.str.startswith(denom)].group.unique()
        if len(groups)>=3:
            candidates = sorted(rng.permutation(groups),key=lambda g: counts.loc[g,'India_Fake'])
            for j,g in enumerate(candidates[:2],1):
                reserved[counts.index.get_loc(g)] = j
    for trial in range(15):
        order = np.argsort(-sizes.sum(1)-rng.random(len(sizes)))
        remaining = targets.copy()
        assignment = np.zeros(len(sizes),int)
        for i in list(reserved)+[k for k in order if k not in reserved]:
            gain = ((2*remaining-sizes[i])*sizes[i]/targets**2).sum(1)
            j = reserved.get(i,gain.argmax())
            remaining[j] -= sizes[i]
            assignment[i] = j
        score = ((remaining/targets)**2).sum()
        if score<best and ((targets-remaining)>.5).all():
            best, chosen = score, assignment.copy()
    if not np.isfinite(best):
        raise ValueError('No valid partition found. Use grouped cross-validation or gather more notes.')
    clean['split'] = clean.group.map(dict(zip(counts.index,np.array(SPLITS)[chosen])))
    clean['target'] = clean.label.map(CLASSES.index)
    for col in ['group','source','sha256']:
        assert clean.groupby(col).split.nunique().max()==1
    print(pd.crosstab(clean.split,clean.label,margins=True))
    for name in SPLITS:
        clean[clean.split==name].to_csv(DATA/f'{name}_manifest.csv',index=False)
    return clean

if __name__=='__main__':
    split(audit())
