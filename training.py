import sys
import random
import json
import time
import numpy as np
import pandas as pd
import psutil
import torch
from torch import nn
from torch.utils.data import Dataset, DataLoader
from torchvision import transforms as T
from torchvision.transforms import InterpolationMode
from sklearn.metrics import precision_recall_fscore_support, recall_score
from tqdm.auto import tqdm
from scan import ROOT, CACHE, DATA, REPORTS, MODELS, SIZE
from audit import CLASSES, SEED
from model_architecture import build, load_model

torch.hub.set_dir(str(ROOT/'.torch/hub'))
DEVICE = 'cuda' if torch.cuda.is_available() else 'cpu'
RAM = psutil.virtual_memory()
GPU = torch.cuda.get_device_properties(0).total_memory if DEVICE=='cuda' else 0
torch.set_num_threads(min(6,psutil.cpu_count(logical=False) or 2))
from preprocessing import MEAN, STD, decode
from PIL import Image
CFG = dict(seed=SEED, batch=64 if GPU>=8*2**30 else 32 if RAM.available>2**30 else 8,
           epochs=5, head_epochs=8, tune_epochs=6, patience=3, lr=.002,
           head_rates=[.003,.001], tune_lr=.0004, weight_decay=.001, clip=2.,
           sampling_power=.72, rotation=3, translate=.015, zoom=.03, jitter=.08)
NORMALIZE = T.Normalize(MEAN,STD)

def seed_all():
    random.seed(CFG['seed'])
    np.random.seed(CFG['seed'])
    torch.manual_seed(CFG['seed'])
    torch.backends.cudnn.deterministic = True
    torch.backends.cudnn.benchmark = False

def augmentation():
    z,t,b = CFG['zoom'], CFG['translate'], CFG['jitter']
    return T.Compose([T.RandomAffine(CFG['rotation'],translate=(t,t),scale=(1-z,1+z),
                                     interpolation=InterpolationMode.BILINEAR,fill=128),
                      T.ColorJitter(brightness=b,contrast=b)])

class Notes(Dataset):
    def __init__(self,split,augment=False):
        self.frame = pd.read_csv(DATA/f'{split}_manifest.csv')
        self.ids = self.frame.idx.to_numpy()
        self.labels = self.frame.target.to_numpy()
        self.cache = np.load(CACHE,mmap_mode='r') if CACHE.exists() else None
        assert not augment or split=='train'
        self.transform = augmentation() if augment else None

    def __len__(self):
        return len(self.ids)

    def __getitem__(self,i):
        if self.cache is None:
            with Image.open(ROOT / self.frame.path.iat[i]) as image:
                x = np.asarray(decode(image))
        else:
            x = self.cache[self.ids[i]]
        if self.transform:
            x = np.asarray(self.transform(Image.fromarray(x)))
        return torch.tensor(x).permute(2,0,1), int(self.labels[i])

def loader(dataset,shuffle=False):
    sampler = None
    if shuffle:
        counts = np.bincount(dataset.labels)
        weights = counts[dataset.labels]**(-CFG['sampling_power'])
        sampler = torch.utils.data.WeightedRandomSampler(weights,len(dataset))
    return DataLoader(dataset,batch_size=CFG['batch'],sampler=sampler,num_workers=0,pin_memory=bool(GPU))

def inputs(x):
    x = x.to(DEVICE,memory_format=torch.channels_last)
    return NORMALIZE(x.float()/255) if x.dtype==torch.uint8 else x.float()

class Features(Dataset):
    def __init__(self,model,split,augment=False):
        notes = Notes(split,augment)
        self.labels = notes.labels
        path = DATA/f'{split}_{int(augment)}_features.npy'
        self.values = np.lib.format.open_memmap(path,mode='w+',dtype='float32',
                                                shape=(len(notes),320,7,7))
        offset = 0
        backbone = model.features[:-1].eval()
        with torch.no_grad():
            for x,_ in tqdm(loader(notes),desc=path.stem,mininterval=15,file=sys.stdout):
                self.values[offset:offset+len(x)] = backbone(inputs(x)).cpu().numpy()
                offset += len(x)
        self.values.flush()

    def __len__(self):
        return len(self.labels)

    def __getitem__(self,i):
        return torch.from_numpy(self.values[i]),int(self.labels[i])

def metrics(y,p):
    pr,rc,f,_ = precision_recall_fscore_support(y,p,labels=range(4),average='macro',zero_division=0)
    return dict(accuracy=float((y==p).mean()),precision=float(pr),recall=float(rc),macro_f1=float(f),
                fake_recall=recall_score(y%2,p%2,zero_division=0))

def save(model,arch,path,**extra):
    mapping = dict(zip(CLASSES,range(4)))
    config = dict(architecture=arch,class_to_idx=mapping,num_classes=4,input_size=[3,SIZE,SIZE],
                  normalization=dict(mean=MEAN,std=STD),training=CFG,
                  preprocessing='Pillow draft RGB at 224, EXIF transpose, alpha on gray, bilinear pad RGB 128, /255',**extra)
    torch.save(dict(state_dict=model.state_dict(),config=config,**config),path)
    return config


def train_epoch(net,batches,loss_fn,opt,scaler):
    net.train()
    if isinstance(net,nn.Sequential) and not next(net[0].parameters()).requires_grad:
        net[0].eval()
    total = correct = n = 0
    for x,y in batches:
        y = y.to(DEVICE)
        opt.zero_grad(set_to_none=True)
        with torch.autocast(DEVICE,enabled=bool(GPU)):
            logits = net(inputs(x))
            loss = loss_fn(logits,y)
        scaler.scale(loss).backward()
        scaler.unscale_(opt)
        nn.utils.clip_grad_norm_(net.parameters(),CFG['clip'])
        scaler.step(opt)
        scaler.update()
        total += loss.item()*len(y)
        correct += (logits.argmax(1)==y).sum().item()
        n += len(y)
    return total/n, correct/n

@torch.inference_mode()
def validate(net,batches):
    net.eval()
    actual,logits = [],[]
    for x,y in batches:
        actual.append(y)
        logits.append(net(inputs(x)).cpu())
    out,y = torch.cat(logits),torch.cat(actual)
    m = metrics(y.numpy(),out.argmax(1).numpy())
    m['loss'] = nn.functional.cross_entropy(out,y).item()
    return m,y.numpy(),out.softmax(1).numpy()

def history():
    return pd.read_csv(REPORTS/'training_history.csv')

def fit(model,arch,stage,train,val,epochs,rate,reset=False):
    seed_all()
    if arch=='custom':
        net = model
    else:
        model.requires_grad_(False)
        if stage=='tune':
            model.features[-1].requires_grad_(True)
        model.classifier.requires_grad_(True)
        net = nn.Sequential(model.features[-1],model.avgpool,nn.Flatten(),model.classifier)
    loss_fn = nn.CrossEntropyLoss()
    opt = torch.optim.AdamW(filter(lambda p:p.requires_grad,net.parameters()),lr=rate,weight_decay=CFG['weight_decay'])
    scheduler = torch.optim.lr_scheduler.ReduceLROnPlateau(opt,mode='max',factor=.4,patience=1)
    scaler = torch.amp.GradScaler(DEVICE,enabled=bool(GPU))
    records = [] if reset else history().to_dict('records')
    best, stale = (-1.,),0
    for epoch in range(1,epochs+1):
        start = time.time()
        lr = opt.param_groups[0]['lr']
        if stage.startswith('head'):
            # Keep the pretrained batch statistics frozen.
            net[0].requires_grad_(False)
        loss,acc = train_epoch(net,loader(train,True),loss_fn,opt,scaler)
        m,_,_ = validate(net,loader(val))
        row = dict(stage=stage,epoch=epoch,lr=lr,train_loss=loss,train_accuracy=acc,
                   **{'val_'+k:v for k,v in m.items()})
        records.append(row)
        pd.DataFrame(records).to_csv(REPORTS/'training_history.csv',index=False)
        print(stage,epoch,round(time.time()-start,1),m,flush=True)
        key = (m['macro_f1'],m['fake_recall'],m['accuracy'],-m['loss'])
        if key>best:
            save(model,arch,MODELS/f'{stage}.pth',stage=stage,epoch=epoch)
            best,stale = key,0
        else:
            stale += 1
        scheduler.step(m['macro_f1'])
        if stale>=CFG['patience']:
            break

def ranking():
    return history().sort_values(['val_macro_f1','val_fake_recall','val_accuracy','val_loss'],
                                 ascending=[False,False,False,True]).drop_duplicates('stage')

def custom():
    seed_all()
    model = build('custom').to(DEVICE,memory_format=torch.channels_last)
    fit(model,'custom','custom',Notes('train',True),Notes('validation'),CFG['epochs'],CFG['lr'],True)

def transfer():
    seed_all()
    arch = 'efficientnet_b0'
    model = build(arch,True).to(DEVICE,memory_format=torch.channels_last)
    train = Features(model,'train',True)
    val = Features(model,'validation')
    for i,lr in enumerate(CFG['head_rates']):
        seed_all()
        model.classifier[1].reset_parameters()
        fit(model,arch,f'head{i}',train,val,CFG['head_epochs'],lr)
    table = ranking()
    head = table[table.stage.str.startswith('head')].iloc[0].stage
    model,_ = load_model(MODELS/f'{head}.pth',DEVICE)
    fit(model,arch,'tune',train,val,CFG['tune_epochs'],CFG['tune_lr'])

if __name__=='__main__':
    if (MODELS/'evaluation_report.json').exists():
        raise FileExistsError('Use a separate experiment directory. Existing evaluation preserved.')
    print(DEVICE,CFG,flush=True)
    custom()
    transfer()
    print(ranking())

