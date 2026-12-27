// Only for ride notifications: tapping one brings Next Stop back. No fetch handler, so nothing is cached.
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>l[0]?l[0].focus():clients.openWindow('/')));});
