import assert from 'node:assert/strict'

// Each page has its own cookies and storage, even when two users share the browser.
export async function launchBrowser(url, timeout=10000) {
  const {chromium}=await import(process.env.PLAYWRIGHT_MODULE || 'playwright')
  const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL || undefined,headless:true})
  const errors=[]
  async function newPage({session,...options}={}) {
    const context=await browser.newContext({locale:'de-DE',viewport:{width:1360,height:850},...options})
    context.setDefaultTimeout(timeout)
    context.on('page',page=>page.on('pageerror',error=>errors.push(error.message)))
    if(session) {
      const [name,value]=session.cookie.split('=')
      await context.addCookies([{name,value,url:url+'/',httpOnly:true,sameSite:'Strict'}])
    }
    return context.newPage()
  }
  async function close() {
    try {
      await Promise.all(browser.contexts().map(context=>context.close()))
    } finally {
      await browser.close()
    }
    assert.deepEqual(errors,[],'Unerwartete Fehler im Browser')
  }
  return {newPage,errors,close}
}

export async function browserFixture(t,url) {
  const {newPage,close}=await launchBrowser(url)
  t.after(close)
  return newPage
}
