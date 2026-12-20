"""Consistency checks without running the model on the test set again."""
import json
import io
import pandas as pd
from PIL import Image
from audit import CLASSES, SPLITS
from scan import DATA, MODELS, REPORTS, ROOT
from preprocessing import decode, SIZE

def verify_data():
    for mode,fmt in [('L','JPEG'),('RGBA','PNG'),('RGB','BMP'),('RGB','WEBP')]:
        buf = io.BytesIO()
        Image.new(mode,(450,200)).save(buf,fmt)
        buf.seek(0)
        with Image.open(buf) as im:
            processed = decode(im)
            assert processed.size==(SIZE,SIZE) and processed.mode=='RGB'
    df = pd.read_csv(DATA/'dataset_manifest.csv',keep_default_na=False)
    clean = pd.concat([pd.read_csv(DATA/f'{name}_manifest.csv').assign(split=name) for name in SPLITS])
    assert clean.path.is_unique and clean.sha256.is_unique
    assert set(clean.path)==set(df[df.eligible].path)
    assert not clean.conflict.any()
    assert all(CLASSES[i]==name for i,name in zip(clean.target,clean.label))
    assert (pd.crosstab(clean.split,clean.label)>0).all().all()
    for col in ['group','source','sha256']:
        assert clean.groupby(col).split.nunique().max()==1
    by_path = clean.set_index('path').split
    pairs = pd.read_csv(DATA/'near_review.csv')
    a,b = pairs.path.map(by_path),pairs.other.map(by_path)
    cross = a.notna() & b.notna() & (a!=b)
    assert not (pairs.linked & cross).any()
    by_source = clean.drop_duplicates('source').set_index('source').split
    notes = pd.read_csv(DATA/'note_matches.csv')
    a,b = notes.source.map(by_source),notes.other.map(by_source)
    assert not (a.notna() & b.notna() & (a!=b)).any()
    print(len(clean),'eligible images. No known group overlap.')
    print(int(cross.sum()),'cross-split hash candidates did not meet the similarity linkage rule.')
    return clean

def verify_results(clean):
    from predict import classify
    import numpy as np
    report = json.loads((MODELS/'evaluation_report.json').read_text())
    preds = pd.read_csv(REPORTS/'test_predictions.csv')
    assert preds.path.tolist()==clean[clean.split=='test'].path.tolist()
    assert np.isclose((preds.label==preds.prediction).mean(),report['test']['accuracy'])
    np.testing.assert_allclose(preds[CLASSES].sum(axis=1),1.,atol=1e-6)
    assert np.array_equal(preds[CLASSES].idxmax(axis=1),preds.prediction)
    assert np.array_equal(pd.crosstab(preds.label,preds.prediction).reindex(
        index=CLASSES,columns=CLASSES,fill_value=0),report['confusion_matrix'])
    fake = preds.label.str.endswith('_Fake')
    far = preds.prediction[fake].str.endswith('_Real').mean()
    assert np.isclose(far,report['false_acceptance_rate'])
    example = ROOT/clean[clean.split=='validation'].iloc[0].path
    result = classify(example)
    assert list(result['probabilities'])==CLASSES
    print('Verified saved predictions, confusion counts, false acceptance and standalone inference.')

if __name__=='__main__':
    clean = verify_data()
    if (MODELS/'evaluation_report.json').exists():
        verify_results(clean)
