import json, urllib.request, http.cookiejar, random, datetime, sys
BASE=sys.argv[1]
def session():
    cj=http.cookiejar.CookieJar(); op=urllib.request.build_opener(urllib.request.HTTPCookieProcessor(cj))
    def call(path, body=None, method=None, headers={}):
        req=urllib.request.Request(BASE+path, data=json.dumps(body).encode() if body is not None else None, method=method or ('POST' if body is not None else 'GET'), headers={'content-type':'application/json',**headers})
        try: return json.loads(op.open(req).read())
        except urllib.error.HTTPError as e: return json.loads(e.read())
    return call
random.seed(3)
a=session(); a('/api/auth/register',{'name':'Aysel Məmmədova','username':'aysel','password':'validpassword1','profileType':'creator'})
titles=['Niyə təqaüd müraciətin rədd olunur? #təqaüd #scholarship','5 addımda motivasiya məktubu #təqaüd','Bir gün mən Chevening müsahibəsinə getdim','IELTS üçün 3 səhv #ielts','Erasmus+ haqqında hər şey #erasmus','Sən də xaricdə oxuya bilərsən #study']
rows=[]
for i in range(50):
    d=datetime.datetime(2026,8,25,9+(i%10))+datetime.timedelta(days=i*2); v=random.randint(1500,22000)
    rows.append({'publishedAt':d.isoformat()+'Z','platform':'Instagram','title':titles[i%6]+f' {i}','views':v,'likes':int(v*random.uniform(.03,.12)),'comments':random.randint(5,90),'shares':random.randint(2,60),'saves':random.randint(5,120)})
for i in range(14):
    d=datetime.datetime(2026,10,10,18)+datetime.timedelta(days=i*4); v=random.randint(3000,50000)
    rows.append({'publishedAt':d.isoformat()+'Z','platform':'TikTok','title':titles[i%6]+f' tt{i}','views':v,'likes':int(v*.08),'comments':random.randint(5,80),'shares':random.randint(5,90)})
a('/api/metrics/import',{'items':rows})
for k,(t,day) in enumerate([('Təqaüd səhvləri — Reels','2026-12-08T10:00:00Z'),('IELTS canlı yayımı','2026-12-10T17:00:00Z'),('Erasmus FAQ carousel','2026-12-14T09:00:00Z'),('Həftəlik Q&A','2026-12-19T19:00:00Z')]):
    a('/api/calendar',{'title':t,'caption':'Qısa təsvir','platform':['Instagram','TikTok'][k%2],'scheduledAt':day,'status':'scheduled' if k<2 else 'draft'})
a('/api/v3/references',{'url':'https://www.tiktok.com/@studyhub.official.az.long.handle/video/7234567890123456789'})
a('/api/v3/references',{'url':'https://www.instagram.com/some.creator/'})
ag=session(); ag('/api/auth/register',{'name':'Nigar Əliyeva','username':'brightagency','password':'validpassword1','profileType':'agency'})
ag('/api/v3/workspace',{'name':'Bright Creative Marketing & Digital Strategy Agency Baku Branch'},method='PATCH')
c1=ag('/api/v3/clients',{'name':'Code Academy Baku'})['item']['id']; c2=ag('/api/v3/clients',{'name':'Study Abroad Hub — Təqaüd və Xaricdə Təhsil Mərkəzi'})['item']['id']
b=session(); b('/api/auth/register',{'name':'Rauf Həsənov','username':'raufcreator','password':'validpassword1','profileType':'creator'})
ag('/api/v3/workspace/members',{'username':'raufcreator','role':'content_creator','clientIds':[c1]}); ag('/api/v3/workspace/members',{'username':'aysel','role':'manager'})
for cid,topic in [(c1,'Python dərsi #python #kod'),(c2,'Təqaüd proqramı #təqaüd')]:
    rr=[]
    for i in range(18):
        d=datetime.datetime(2026,8,1,10+i%8)+datetime.timedelta(days=i*5); v=random.randint(800,15000)
        rr.append({'publishedAt':d.isoformat()+'Z','platform':'Instagram','title':f'{"Niyə " if i%3==0 else "5 addımda "}{topic} {i}','views':v,'likes':int(v*random.uniform(.03,.1)),'comments':random.randint(2,50),'shares':random.randint(1,30),'saves':random.randint(1,40)})
    ag('/api/metrics/import',{'items':rr},headers={'x-client-id':cid}); ag('/api/calendar',{'title':'Həftəlik Reels','scheduledAt':'2026-12-10T10:00:00Z'},headers={'x-client-id':cid})
ag('/api/campaigns',{'title':'Qış qəbulu kampaniyası','brief':'Qış qəbulu'},headers={'x-client-id':c2})
n=session(); n('/api/auth/register',{'name':'Aynur Məmmədova-Qasımova Hüseynzadə Əliyeva','username':'newuser_with_a_very_long_name','password':'validpassword1','profileType':'personal_brand'})
for sess,prof in [(a,{'sector':'Təhsil','audience':'Tələbələr','goal':'engagement','voice':'səmimi','platforms':['instagram','tiktok'],'complete':True}),(ag,{'complete':True}),(b,{'skip':True}),(n,{'skip':True})]:
    sess('/api/v3/onboarding/profile',prof,method='PUT')
adm=session(); adm('/api/auth/register',{'name':'Platform Admin','username':'adminuser','password':'validpassword1','profileType':'creator'}); adm('/api/v3/onboarding/profile',{'skip':True},method='PUT')
print('seeded')
