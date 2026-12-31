import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'

// Observe the real Blob URLs without retaining the file or replacing the download.
export async function jsonDownload(page,trigger) {
  const tracker=await page.evaluateHandle(()=>{
    const objects=new Map()
    const {createObjectURL,revokeObjectURL}=URL
    URL.createObjectURL=blob=>{
      const url=createObjectURL.call(URL,blob)
      objects.set(url,{type:blob.type,revoked:false})
      return url
    }
    URL.revokeObjectURL=url=>{
      revokeObjectURL.call(URL,url)
      if (objects.has(url)) objects.get(url).revoked=true
    }
    return {objects,restore(){Object.assign(URL,{createObjectURL,revokeObjectURL})}}
  })
  try {
    const [download]=await Promise.all([page.waitForEvent('download'),trigger.click()])
    const url=download.url()
    const raw=await readFile(await download.path(),'utf8')
    await download.delete()
    assert.equal(await tracker.evaluate(({objects},url)=>objects.get(url)?.type,url),'application/json')
    await page.waitForFunction(({tracker,url})=>tracker.objects.get(url)?.revoked,{tracker,url},{timeout:10000})
    return {raw,name:download.suggestedFilename()}
  } finally {
    await tracker.evaluate(state=>state.restore())
    await tracker.dispose()
  }
}
