from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
root=Path(__file__).resolve().parents[1]
with sync_playwright() as p:
 b=p.chromium.launch(channel='chrome',headless=True)
 page=b.new_page(viewport={'width':1440,'height':960})
 errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto((root/'index.html').as_uri())
 page.wait_for_timeout(300)
 page.screenshot(path=str(root.parent/'preview.png'),full_page=True)
 def click(k):page.locator('#'+k).click(timeout=3000)
 def text(k):return page.locator('#'+k).inner_text(timeout=3000)
 def change(k,v):page.locator('#'+k).fill(str(v))
 initial=text('value');change('x0',3600);assert initial!=text('value')
 click('save');click('reset');click('saved');click('r0');assert initial!=text('value')
 click('loan');assert '%' in text('value')
 for lab in ['boost','shape','forecast','cluster','category','sentiment','anomaly','csv']:
  click('go'+lab);page.wait_for_timeout(150)
  print(lab,text('content')[:30].encode(),errors,flush=True)
  if lab in ('forecast','boost','cluster'):
   click('start');page.wait_for_timeout(1100);click('start')
  if lab=='cluster':page.locator('#near button').first.click()
  if lab=='sentiment':change('reviews','Wonderful design\nBad service\nExcellent delivery');assert '33%' in text('sout')
  if lab=='anomaly':click('stream');click('spike');assert 'Sample' in text('alerts')
  if lab=='csv':
   page.locator('#upload').set_input_files({'name':'demo.csv','mimeType':'text/csv','buffer':b'a,b,class\n1,a,Y\n2,a,Y\n3,b,N\n4,b,N\n4,b,'})
   page.wait_for_timeout(200);assert 'N' in text('result')
 page.set_viewport_size({'width':390,'height':844})
 for lab in ['sim','forecast','cluster','anomaly','sentiment','category','boost','shape','csv']:
  click('menu');click('go'+lab);page.wait_for_timeout(250)
  if lab=='sim':page.screenshot(path=str(root.parent/'mobile.png'),full_page=True)
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),lab
 assert not errors,errors
 b.close()
 print('UI checks passed')

