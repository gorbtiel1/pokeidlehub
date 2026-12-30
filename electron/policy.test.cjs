const {test}=require("node:test");
const assert=require("node:assert/strict");
const {page,https,allowedNavigation,grid}=require("./policy.cjs");
test("quatro perfis sem mistura",()=>{
  for(let n=1;n<=4;n++) assert.equal(page("account-"+n,"https://pokeidle.com","persist:pokeidle-account-"+n).group,"accounts");
  assert.throws(()=>page("account-1","https://pokeidle.com","persist:pokeidle-account-2"));
  assert.throws(()=>page("account-5","https://pokeidle.com","persist:pokeidle-account-5"));
});
test("destinos não autorizados",()=>{
  for(const url of ["http://example.com","file:///etc/passwd","javascript:alert(1)","https://user:pass@example.com"]) assert.throws(()=>https(url));
  assert.throws(()=>page("live-a","https://evil.test/twitch.tv","persist:twitch"));
  const info=page("live-a","https://www.twitch.tv/channel","persist:twitch");
  assert.equal(allowedNavigation(info,"https://id.twitch.tv/login"),true);
  assert.equal(allowedNavigation(info,"https://twitch.tv.evil.test"),false);
  assert.equal(allowedNavigation(info,"file:///tmp/a"),false);
});
test("mosaico 2 por 2 sem sobreposições ou pixels perdidos",()=>{
  assert.deepEqual(grid(4,101,101),[
    {x:0,y:0,width:50,height:50},{x:50,y:0,width:51,height:50},
    {x:0,y:50,width:50,height:51},{x:50,y:50,width:51,height:51}
  ]);
  assert.deepEqual(grid(0,100,100),[]);
});
