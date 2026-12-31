import {launchBrowser} from './browser-fixture.mjs'

export async function inBrowser(url,owner,run) {
  const origin=new URL(url).origin
  const {newPage,errors,close}=await launchBrowser(origin,7500)
  try {
    const tab=(width,height)=>newPage({viewport:{width,height}})
    const page=await newPage({session:owner,viewport:{width:1260,height:920}})
    const button=(name,scope=page)=>scope.getByRole('button',{name,exact:true})
    const modal=page.getByRole('dialog')
    await run({origin,errors,tab,page,button,modal})
  } finally {await close()}
}
