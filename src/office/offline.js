/* Copyright 2026 SimBizz. Apache-2.0. */
if('serviceWorker' in navigator && (location.protocol==='https:'||location.hostname==='localhost'||location.hostname==='127.0.0.1')){
 navigator.serviceWorker.register('./sw.js').catch(error=>console.warn('Offline caching unavailable:',error.message));
}
