// The public site runs under a repository path, independently of other sites.
export const pages=typeof __ZHISHI_PAGES__!=='undefined' && __ZHISHI_PAGES__
export const root=pages?'./':'/'
export const prefix=pages?'zhishi:'+new URL('./',document.baseURI).pathname+':':''
export const recordPath=uid=>prefix+'zhishi-v1:'+uid
export const cachePrefix=pages?'zhishi-pages:'+new URL('./',document.baseURI).pathname+':':'zhishi-desk-'
