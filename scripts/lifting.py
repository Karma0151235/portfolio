"""The Lifting Yard's data, from a Hevy export:  python3 scripts/lifting.py path/to/workout_data.csv 2026-12-28
Writes public/lifting/sessions.json (every session, fetched by the wall) and src/lifting/log.json (what the graphs need).
The second argument is the day the export was made; keep AS_OF in src/content/lifting.ts the same."""
import collections, csv, datetime, json, re, sys
r=list(csv.DictReader(open(sys.argv[1],encoding='utf-8-sig')))
ASOF=datetime.date.fromisoformat(sys.argv[2])
P=lambda s:datetime.datetime.strptime(s,'%d %b %Y, %H:%M')
for x in r:x['d']=P(x['start_time']);x['w']=float(x['weight_kg'] or 0);x['n']=int(float(x['reps'] or 0))
num=lambda v:int(v) if v==int(v) else v
S=collections.OrderedDict()
for x in sorted(r,key=lambda x:x['d']):S.setdefault(x['start_time'],[]).append(x)
SQ,BP,SD,DL='Squat (Barbell)','Bench Press (Barbell)','Sumo Deadlift','Deadlift (Barbell)'
G={'s':re.compile(r'^(Pause )?Squat \(Barbell'),'b':re.compile(r'Bench Press \(Barbell|Larsen|Close Grip|Spoto'),'d':re.compile(r'^Sumo Dead|^Deadlift \(Bar|Straight Leg|Romanian Deadlift \(Bar')}
main={SQ:'s',BP:'b',SD:'d',DL:'d'}
names=[];ix={};best={'s':0,'b':0,'d':0};prs=[];ses=[];mx=collections.defaultdict(float)
for x in r:
    if x['n']:mx[x['exercise_title']]=max(mx[x['exercise_title']],x['w'])
last=1
# the Novice Cup, which isn't in the log
MEET=[('s',150),('b',85),('d',172.5)];met=False
for v in S.values():
    d=v[0]['d']
    if not met and str(d.date())>'2024-01-19':
        met=True
        for k,m in MEET:
            if m>best[k]:best[k]=m;prs.append(['2024-01-19',k,num(m)])
    t=re.match(r'[MW](\d+)W(\d)D(\d)',v[0]['title'])
    if t:last=int(t[1])
    o={'day':str(d.date()),'m':int(t[1]) if t else (last if last>1 else None),'c':f'M{t[1]}W{t[2]}D{t[3]}' if t else None,'min':round((P(v[0]['end_time'])-d).seconds/60),'t':round(sum(x['w']*x['n'] for x in v)/1000,2),'pr':[],'n':sum(1 for x in v if x['set_type']!='warmup'),'x':[]}
    for k,g in G.items():o[k]=round(sum(x['w']*x['n'] for x in v if g.search(x['exercise_title']))/1000,2)
    for x in v:
        e=x['exercise_title']
        if e not in ix:ix[e]=len(names);names.append(e)
        if not o['x'] or o['x'][-1][0]!=ix[e]:o['x'].append([ix[e],[]])
        dur=int(float(x['duration_seconds'] or 0)) if not x['n'] else 0
        o['x'][-1][1].append([num(x['w']),x['n'],{'warmup':1,'dropset':2,'failure':3}.get(x['set_type'],0)]+([dur] if dur else []))
    for k in 'sbd':
        m=max([x['w'] for x in v if main.get(x['exercise_title'])==k and x['n']] or [0])
        if m>best[k]:best[k]=m;o['pr'].append([k,num(m)]);prs.append([o['day'],k,num(m)])
    ses.append(o)
e1=lambda x:x['w'] if x['n']==1 else x['w']*(1+x['n']/30)
core=[('squat',SQ),('bench',BP),('sumo',SD),('larsen','Larsen Press (Barbell)'),('conv',DL),('sldl','Straight Leg Deadlift'),('incline','Incline Bench Press (Dumbbell)')]
lifts=[]
for k,t in core:
    M=collections.OrderedDict();days=set();allsets=0;top=(0,0,None);run=0
    for x in sorted((x for x in r if x['exercise_title']==t and x['n']),key=lambda x:x['d']):
        days.add(x['d'])
        if x['set_type']=='warmup':continue
        allsets+=1;m=M.setdefault(x['d'].strftime('%Y-%m'),{'h':0,'e':0,'n':0,'t':0})
        m['h']=max(m['h'],x['w']);m['n']+=1;m['t']+=x['w']*x['n']/1000
        if x['n']<=8:m['e']=max(m['e'],e1(x))
        if x['w']>top[0] or (x['w']==top[0] and x['n']>top[1]):top=(x['w'],x['n'],str(x['d'].date()))
    lifts.append({'k':k,'name':t,'days':len(days),'sets':allsets,'top':[num(top[0]),top[1],top[2]],'m':[[a,num(b['h']),round(b['e'],1),b['n'],round(b['t'],1)] for a,b in M.items()]})
B=collections.OrderedDict()
for x in r:
    t=re.match(r'[MW](\d+)W(\d)D(\d)',x['title'])
    if t:
        b=B.setdefault(int(t[1]),{'d':x['d'],'w':collections.defaultdict(set),'sets':0,'b':0,'db':0,'e':0});b['d']=min(b['d'],x['d']);b['w'][int(t[2])].add(int(t[3]))
        if x['set_type']!='warmup' and x['n']:
            b['sets']+=1
            if G['b'].search(x['exercise_title']):b['b']+=1
            if x['exercise_title'] in('Bench Press (Dumbbell)','Incline Bench Press (Dumbbell)'):b['db']+=1
            if x['exercise_title']==BP and x['n']<=8:b['e']=max(b['e'],e1(x))
blocks=[]
for m in sorted(B):
    b=B[m];n=sum(len(q) for q in b['w'].values());blocks.append({'m':m,'d':str(b['d'].date()),'weeks':len(b['w']),'n':n,'sets':b['sets'],'bench':b['b'],'db':b['db'],'e':round(b['e'],1)})
tops=lambda names:[[str(v[0]['d'].date()),*max(((num(x['w']),x['n']) for x in v if x['exercise_title'] in names and x['n'] and x['set_type']!='warmup'),default=(0,0))] for v in S.values()]
sq=[q for q in tops([SQ]) if q[1]]
dl=[]
for v in S.values():
    q=[x for x in v if x['exercise_title']==SD and x['n'] and x['n']<=8 and x['set_type']!='warmup']
    if q:
        a=max(q,key=e1);dl.append([str(v[0]['d'].date()),num(a['w']),a['n'],round(e1(a),1)])
on180={str(v[0]['d'].date()) for v in S.values() if any(x['exercise_title']==SQ and x['w']==180 for x in v)}
sq=[q+[1 if q[0] in on180 else 0] for q in sq]
monday=lambda d:d-datetime.timedelta(days=d.weekday())
weeks={monday(v[0]['d'].date()) for v in S.values()}
span=(monday(ASOF)-min(weeks)).days//7   # whole weeks only: the one the export was made in has barely begun
pre=sum(1 for o in ses if o['m'] is None)
rows=-(-pre//18)+len({o['m'] for o in ses if o['m'] is not None})
dump=lambda f,o:json.dump(o,open(f,'w'),separators=(',',':'),ensure_ascii=False)
dump('public/lifting/sessions.json',{'names':names,'max':[num(mx[n]) for n in names],'ses':ses})
dump('src/lifting/log.json',{'sessions':len(ses),'weeks':len(weeks),'span':span,'rows':rows,'lifts':lifts,'blocks':blocks,'sq':sq,'dl':dl})
print(len(ses),'sessions,',len(weeks),'of',span,'weeks,',rows,'rows')
