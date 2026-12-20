import json
import pickle
import numpy as np
import pandas as pd
import torch
from PIL import Image
from torchvision.transforms.functional import pil_to_tensor
from sklearn.metrics import classification_report, confusion_matrix
from audit import CLASSES
from scan import MODELS, REPORTS, decode
from training import DEVICE, Notes, loader, inputs, validate, ranking, history, save, load_model
from plots import curves, performance

EXPORT = MODELS/'currency_detection_model.pth'
REPORT = MODELS/'evaluation_report.json'

def write_json(path,data):
    path.write_text(json.dumps(data,indent=2,allow_nan=False),encoding='utf8')

@torch.inference_mode()
def probabilities(model,path):
    with Image.open(path) as im:
        x = pil_to_tensor(decode(im)).unsqueeze(0)
    return model(inputs(x)).softmax(1)[0].cpu()

def predict(path):
    model,cfg = load_model(EXPORT,DEVICE)
    prob = probabilities(model,path)
    label = CLASSES[int(prob.argmax())]
    country,auth = label.split('_')
    print(f'Predicted country: {country}\nAuthenticity: {auth}\nClass: {label}\nConfidence: {prob.max():.2%}')
    for name,value in zip(CLASSES,prob):
        print(f'{name}: {value:.2%}')
    if prob.max().item()<cfg['warning_threshold']:
        print('Low confidence. Review manually.')
    return prob

def select_export():
    best = ranking().iloc[0]
    model,cfg = load_model(MODELS/f'{best.stage}.pth',DEVICE)
    val = Notes('validation')
    metrics,y,prob = validate(model,loader(val))
    assert np.isclose(metrics['macro_f1'],best.val_macro_f1,atol=1e-5), (metrics,best)
    correct = prob.argmax(1)==y
    threshold = float(np.quantile(prob[correct].max(1),.05)) if correct.any() else 1.
    config = save(model,cfg['architecture'],EXPORT,stage=str(best.stage),epoch=int(best.epoch),
                  warning_threshold=threshold,validation=metrics)
    reloaded,_ = load_model(EXPORT,DEVICE)
    verification = []
    from scan import ROOT
    for row in val.frame.drop_duplicates('label').itertuples():
        original = probabilities(model,ROOT/row.path)
        restored = probabilities(reloaded,ROOT/row.path)
        torch.testing.assert_close(original,restored)
        cached = prob[val.frame.index[val.frame.path==row.path][0]]
        np.testing.assert_allclose(original.numpy(),cached,atol=1e-5)
        verification.append(dict(path=row.path,max_difference=float((original-restored).abs().max())))
    write_json(REPORTS/'reload_check.json',verification)
    write_json(MODELS/'class_names.json',dict(classes=CLASSES,class_to_idx=config['class_to_idx']))
    write_json(MODELS/'model_config.json',config)
    (MODELS/'currency_metadata.pkl').write_bytes(pickle.dumps(config))
    curves(history())
    ranking().to_csv(REPORTS/'comparison.csv',index=False)
    return config

def evaluate():
    if REPORT.exists():
        raise FileExistsError('The test report exists. Read the saved results instead.')
    model,cfg = load_model(EXPORT,DEVICE)
    test = Notes('test')
    metrics,y,prob = validate(model,loader(test))
    p = prob.argmax(1)
    fake,accepted = y%2==1,p%2==0
    low = prob.max(1)<cfg['warning_threshold']
    frame = test.frame[['path','source','group','label']].copy()
    frame['prediction'] = np.array(CLASSES)[p]
    frame['low_confidence'] = low
    frame['false_accept'] = fake & accepted
    frame['false_reject'] = ~fake & ~accepted
    frame['wrong_country'] = y//2!=p//2
    frame[CLASSES] = prob
    frame.to_csv(REPORTS/'test_predictions.csv',index=False)
    def summary(actual,predicted,names):
        return classification_report(actual,predicted,target_names=names,zero_division=0,output_dict=True)
    four = summary(y,p,CLASSES)
    matrix = confusion_matrix(y,p)
    report = dict(architecture=cfg['architecture'],stage=cfg['stage'],validation=cfg['validation'],
                  test=metrics,weighted_f1=four['weighted avg']['f1-score'],classes=four,
                  country=summary(y//2,p//2,['Bangladesh','India']),
                  authenticity=summary(y%2,p%2,['Real','Fake']),
                  false_acceptance_rate=float(accepted[fake].mean()),
                  false_rejection_rate=float((~accepted[~fake]).mean()),
                  errors={c:int(frame[c].sum()) for c in ['false_accept','false_reject','wrong_country','low_confidence']},
                  confusion_matrix=matrix.tolist(),warning_threshold=cfg['warning_threshold'],
                  independent_groups=frame.groupby('label').group.nunique().to_dict(),
                  limitations=[
                      'Only 19 Indian source frames. Fake variants appear edited. Six Indian test images cannot establish Indian performance.',
                      'Bangladesh uses detail views and India uses full notes. Country may reflect capture style.',
                      'Views and near repeats within each split are correlated. Scores are image-level.',
                      'Similarity screening can miss related notes. No external or device-disjoint test.',
                      'Softmax is uncalibrated. Experimental only. No legal or physical authentication.'])
    write_json(REPORT,report)
    (REPORTS/'classification_report.txt').write_text(classification_report(
        y,p,target_names=CLASSES,digits=5,zero_division=0),encoding='utf8')
    performance(matrix,four)
    return report

if __name__=='__main__':
    if REPORT.exists():
        raise FileExistsError(REPORT)
    print(select_export())
    print(evaluate()['test'])
