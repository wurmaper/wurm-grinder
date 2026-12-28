// Talks to the local launcher: keeps it alive while a tab is open, and shows a
// notice when a newer release is out. The online copy needs neither.
(function () {
    if (location.hostname !== '127.0.0.1' && location.hostname !== 'localhost') { return; }

    var RELEASE_API = 'https://api.github.com/repos/wurmaper/wurm-grinder/releases/latest';

    function getJson(url) {
        return fetch(url, { cache: 'no-store' }).then(function (r) {
            if (!r.ok) { throw new Error(r.status); }
            return r.json();
        });
    }

    function parse(version) {
        return String(version).replace(/^v/i, '').split('.').map(function (p) {
            return parseInt(p, 10) || 0;
        });
    }

    function isNewer(a, b) {
        a = parse(a); b = parse(b);
        for (var i = 0; i < Math.max(a.length, b.length); i++) {
            if ((a[i] || 0) !== (b[i] || 0)) { return (a[i] || 0) > (b[i] || 0); }
        }
        return false;
    }

    function showNotice(tag) {
        var box = document.createElement('div');
        box.className = 'alert alert-info';
        box.style.cssText = 'margin:0;border-radius:0;text-align:center';
        box.appendChild(document.createTextNode(
            'New version ' + tag + ' is available. Run Update.exe in the Grinder folder to install it. '));
        var close = document.createElement('button');
        close.className = 'btn btn-default btn-xs';
        close.textContent = 'Dismiss';
        close.onclick = function () { box.parentNode.removeChild(box); };
        box.appendChild(close);
        document.body.insertBefore(box, document.body.firstChild);
    }

    function ping() { return getJson('/api/ping'); }

    setInterval(function () { ping().catch(function () {}); }, 20000);
    ping().then(function (local) {
        return getJson(RELEASE_API).then(function (release) {
            if (isNewer(release.tag_name, local.version)) { showNotice(release.tag_name); }
        });
    }).catch(function () { /* offline, or served by something else */ });
})();
