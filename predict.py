"""Standalone inference. Only the checkpoint and two source modules are required."""
import argparse
from pathlib import Path
from PIL import Image
import torch
from torchvision.transforms.functional import pil_to_tensor, normalize
from model_architecture import load_model
from preprocessing import decode, SIZE

CHECKPOINT = Path(__file__).parent/'models/currency_detection_model.pth'

def classify(path,checkpoint=CHECKPOINT):
    return classify_image(path, *load_model(checkpoint))

@torch.inference_mode()
def classify_image(path, model, config):
    """Classify a path or binary stream using a loaded CPU model."""
    if config['input_size']!=[3,SIZE,SIZE]:
        raise ValueError('Incompatible preprocessing size')
    with Image.open(path) as image:
        x = pil_to_tensor(decode(image)).float()/255
    x = normalize(x,**config['normalization'])
    scores = model(x.unsqueeze(0))[0].softmax(0)
    probabilities = {label:scores[i].item() for label,i in config['class_to_idx'].items()}
    label = max(probabilities,key=probabilities.get)
    country,authenticity = label.split('_')
    return dict(country=country,authenticity=authenticity,label=label,
                confidence=probabilities[label],probabilities=probabilities,
                low_confidence=probabilities[label]<config['warning_threshold'])

if __name__=='__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('image',type=Path)
    result = classify(parser.parse_args().image)
    print(result['country'],result['authenticity'],f"{result['confidence']:.2%}")
    for label,p in result['probabilities'].items():
        print(label,f'{p:.2%}')
    if result['low_confidence']:
        print('Low confidence. Review manually.')
    print('Image classification only. This cannot establish authenticity.')
