import http.server,sys,os
os.chdir('/home/user/kana-ime/web')
GONE=set()
class H(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        if self.path.split('?')[0] in GONE: return self.send_error(404)
        super().do_GET()
    def log_message(self,*a):pass
    def do_POST(self):
        import json
        b=json.loads(self.rfile.read(int(self.headers['content-length'])));self.send_response(200 if 'bad' not in self.path else 401);self.send_header('content-type','text/event-stream');self.end_headers()
        if 'chat/completions' in self.path: L=[{'choices':[{'delta':{'content':x}}]} for x in ['▶は','い。',self.headers['authorization'][-4:],b['model']]]
        elif '/v1/messages' in self.path: L=[{'type':'content_block_delta','delta':{'type':'text_delta','text':x}} for x in ['▶は','い。',self.headers['x-api-key'][-4:]]]
        else: L=[{'candidates':[{'content':{'parts':[{'text':x}]}}]} for x in ['▶は','い。',self.headers['x-goog-api-key'][-4:]]]
        self.wfile.write((''.join('data: '+json.dumps(x)+'\n\n' for x in L)+'data: [DONE]\n\n').encode())
    def end_headers(self):
        self.send_header('Content-Security-Policy',"default-src 'self' 'unsafe-inline' data: blob:");self.send_header('Cache-Control','no-store');super().end_headers()
http.server.ThreadingHTTPServer(('127.0.0.1',8123),H).serve_forever()
