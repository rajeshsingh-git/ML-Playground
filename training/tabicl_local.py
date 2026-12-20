"""Optional single-user loopback server for CSV predictions. Never expose on a VPS."""
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
import json, mimetypes, sys
ROOT=Path(__file__).resolve().parents[1]
HOST='127.0.0.1:8742'
FILES={'index.html','models.js','engine.js','style.css','app.js','data.js','house.svg','labs.js'}
def infer(body):
    import pandas as pd
    from tabicl import TabICLClassifier,TabICLRegressor
    j=body['target']
    rows=body['rows']
    x=body['x']
    if not 4<=len(rows)<=2000 or not 2<=len(x)<=40 or not 0<=j<len(x) or any(len(r)!=len(x) for r in rows):
        raise ValueError()
    train=[r for r in rows if r[j]]
    if len(train)<3: raise ValueError()
    df=pd.DataFrame(train+[x]).replace('',float('nan'))
    labels=df.pop(j).iloc[:-1]
    for c in df:
        try: df[c]=pd.to_numeric(df[c])
        except ValueError: df[c]=df[c].astype('category')
    cls=body['task']=='cls'
    model=(TabICLClassifier if cls else TabICLRegressor)(n_estimators=2,device='cpu')
    model.fit(df.iloc[:-1],labels.to_numpy() if cls else pd.to_numeric(labels).to_numpy())
    return str(model.predict(df.iloc[-1:])[0])
class Handler(BaseHTTPRequestHandler):
    def reply(self,status,data,kind='text/plain'):
        self.send_response(status)
        self.send_header('Content-Type',kind)
        self.send_header('Cache-Control','no-store')
        self.send_header('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'")
        self.end_headers()
        self.wfile.write(data)
    def do_GET(self):
        name=self.path[1:] or 'index.html'
        if self.headers.get('Host')!=HOST or name not in FILES:return self.send_error(404)
        self.reply(200,(ROOT/name).read_bytes(),mimetypes.guess_type(name)[0])
    def do_POST(self):
        if self.headers.get('Host')!=HOST or self.headers.get('Origin')!='http://'+HOST or self.path!='/predict' or self.headers.get('Content-Type')!='application/json':return self.send_error(403)
        try:
            n=int(self.headers.get('Content-Length',0))
            if not 0<n<=3_000_000:raise ValueError()
            result=infer(json.loads(self.rfile.read(n)))
            self.reply(200,json.dumps(result).encode(),'application/json')
        except Exception as e:
            print('Prediction failed',type(e).__name__,file=sys.stderr)
            self.reply(422,b'Check the model installation, input table and network for the first download.')
if __name__=='__main__':
    print('Open http://'+HOST+'/#csv')
    HTTPServer(('127.0.0.1',8742),Handler).serve_forever()
