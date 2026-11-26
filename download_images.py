import json,pathlib,hashlib,urllib.parse,subprocess,time,re
root=pathlib.Path(__file__).resolve().parent
assets=json.loads((root/'image-manifest.json').read_text())
folder=root/'images'/'biology';folder.mkdir(parents=True,exist_ok=True)
state=root/'image-download-404.json'
known={8,10,18,21,24,26,28,29,32,33,37,41,42,43,45,46,47,48,51}
missing={assets[str(i)]['file'] for i in known if str(i) in assets}
if state.exists():
 try: missing.update(json.loads(state.read_text()))
 except (ValueError,OSError): pass
def valid(data):
 return len(data)<30000000 and (b'<svg' in data[:8192].lower() or data.startswith((b'\x89PNG\r\n\x1a\n',b'\xff\xd8\xff',b'GIF87a',b'GIF89a')))
def exists(name):
 p=folder/name
 return p.is_file() and valid(p.read_bytes())
items=sorted(assets.values(),key=lambda x:not x['file'].startswith('Blausen'))
last=0
for item in items:
 name=item['file'];target=folder/name
 if exists(name): continue
 if name in missing: print('SKIP 404:',name,flush=True);continue
 time.sleep(max(0,30-(time.monotonic()-last)))
 canonical=name.replace(' ','_');h=hashlib.md5(canonical.encode()).hexdigest();url='https://upload.wikimedia.org/wikipedia/commons/'+h[0]+'/'+h[:2]+'/'+urllib.parse.quote(canonical)
 p=subprocess.run(['/usr/bin/curl','-fLsS','--max-time','60','--max-filesize','30000000','-A','BioLabEducationalDownloader/3.0 (local educational use)','-D','-', '-o',str(target)+'.part',url],capture_output=True)
 last=time.monotonic();part=pathlib.Path(str(target)+'.part')
 if p.returncode==0 and part.exists() and valid(part.read_bytes()):
  part.replace(target);print('OK:',name,flush=True);continue
 part.unlink(missing_ok=True)
 err=p.stderr.decode(errors='replace');print('FAILED:',name,err,flush=True)
 if re.search(r'\b404\b',err):
  missing.add(name);state.write_text(json.dumps(sorted(missing),indent=2))
 if re.search(r'\b429\b',err):
  headers=p.stdout.decode(errors='replace');retry=re.findall(r'^Retry-After:\s*([^\r\n]+)',headers,re.I|re.M)
  print('Rate limited. Stop and retry later. Retry-After:',retry[-1] if retry else 'not supplied',flush=True);break
print(f'{sum(exists(x["file"]) for x in items)}/{len(items)} images available; {sum(exists(x["file"]) for x in items if x["file"].startswith("Blausen"))} Blausen images available.')
