import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import seaborn as sns
import numpy as np
import pandas as pd
from scan import CACHE, REPORTS, DATA
from audit import CLASSES
sns.set_theme(style='whitegrid',context='notebook')

def finish(fig,name):
    fig.tight_layout()
    fig.savefig(REPORTS/(name+'.png'),dpi=135,bbox_inches='tight')
    plt.close(fig)

def eda(df,clean):
    print(df.groupby(['dataset','format','mode']).size())
    print(df[['width','height']].describe())
    print(df.country.value_counts(),df.authenticity.value_counts())
    df.groupby(['width','height','format']).size().to_csv(REPORTS/'resolutions.csv')
    df.groupby(['dataset','country','authenticity','label']).size().to_csv(REPORTS/'inventory.csv')
    fig,axes = plt.subplots(2,2,figsize=(11,8))
    for ax,col in zip(axes.flat,['dataset','country','authenticity','label']):
        values = (clean if col=='label' else df)[col].value_counts()
        bars = ax.barh(values.index,values.values,color=sns.color_palette('crest',len(values)))
        ax.bar_label(bars,padding=4)
        ax.set_xlim(0,values.max()*1.22)
        ax.set_title('Eligible images by class' if col=='label' else 'All files by '+col)
    finish(fig,'class_distribution')
    fig,ax = plt.subplots(figsize=(8,4))
    sns.scatterplot(data=df,x='width',y='height',hue='dataset',s=12,alpha=.55,ax=ax)
    ax.set_title('Original image dimensions in pixels')
    finish(fig,'dimensions')
    cache = np.load(CACHE,mmap_mode='r')
    fig,axes = plt.subplots(4,3,figsize=(8,9))
    for label,row in zip(CLASSES,axes):
        frame = clean[(clean.split=='train') & (clean.label==label)].drop_duplicates('source')
        for ax,idx in zip(row,frame.sample(3,random_state=42).idx):
            ax.imshow(cache[idx])
            ax.set_xticks([])
            ax.set_yticks([])
        row[0].set_ylabel(label)
    finish(fig,'samples')

def curves(history):
    for metric in ('accuracy','loss'):
        stages = list(history.stage.unique())
        fig,axes = plt.subplots(1,len(stages),figsize=(3.6*len(stages),3.4),squeeze=False)
        for ax,stage in zip(axes.flat,stages):
            rows = history[history.stage==stage]
            for key,label in [('train','Training'),('val','Validation')]:
                ax.plot(rows.epoch,rows[key+'_'+metric],marker='.',label=label)
            ax.set(title=stage,xlabel='Epoch',ylabel=metric.title())
            ax.legend()
        finish(fig,'training_'+metric)

def performance(matrix,report):
    fig,ax = plt.subplots(figsize=(7,5))
    sns.heatmap(matrix,annot=True,fmt='d',cmap='Blues',xticklabels=CLASSES,yticklabels=CLASSES,ax=ax)
    ax.set(xlabel='Predicted',ylabel='Actual',title='Held-out images')
    ax.tick_params(axis='x',rotation=25)
    finish(fig,'confusion_matrix')
    fig,ax = plt.subplots(figsize=(9,4))
    pd.DataFrame(report).T.loc[CLASSES,['precision','recall','f1-score']].plot.bar(ax=ax,rot=12,ylim=(0,1.1))
    finish(fig,'class_performance')

if __name__=='__main__':
    eda(pd.read_csv(DATA/'dataset_manifest.csv'),pd.concat([pd.read_csv(DATA/f'{s}_manifest.csv')
                                                           for s in ('train','validation','test')]))
