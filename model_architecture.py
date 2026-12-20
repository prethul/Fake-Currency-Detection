from pathlib import Path
import torch
from torch import nn
from torchvision.models import efficientnet_b0, EfficientNet_B0_Weights

class CurrencyCNN(nn.Module):
    def __init__(self, classes=4):
        super().__init__()
        layers = []
        channels = 3
        for width in (16,32,64,96):
            layers.extend([nn.Conv2d(channels,width,3,stride=2 if channels==3 else 1,
                                     padding=1,bias=False),
                           nn.BatchNorm2d(width),nn.ReLU(inplace=True),nn.MaxPool2d(2)])
            channels = width
        self.features = nn.Sequential(*layers)
        self.classifier = nn.Sequential(nn.AdaptiveAvgPool2d(1),nn.Flatten(),
                                        nn.Linear(96,64),nn.ReLU(),nn.Dropout(.25),nn.Linear(64,classes))

    def forward(self,x):
        return self.classifier(self.features(x))

def build(architecture, pretrained=False):
    if architecture=='custom':
        return CurrencyCNN()
    if architecture!='efficientnet_b0':
        raise ValueError(architecture)
    weights = EfficientNet_B0_Weights.DEFAULT if pretrained else None
    model = efficientnet_b0(weights=weights)
    model.classifier[1] = nn.Linear(model.classifier[1].in_features,4)
    return model

def load_model(path,device='cpu'):
    checkpoint = torch.load(Path(path),map_location='cpu',weights_only=True)
    model = build(checkpoint['architecture'])
    model.load_state_dict(checkpoint['state_dict'],strict=True)
    return model.to(device).eval(), checkpoint['config']
