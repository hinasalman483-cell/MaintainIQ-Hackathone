/* ============================================
   MaintainIQ – QR Code Generator
   Uses QRCode.js library from cdnjs
   Download, Copy Link, Open Page
   ============================================ */

var QRManager = {

  /* Base URL for public pages */
  getPublicUrl: function(assetCode) {
    var base = window.location.href.substring(0, window.location.href.lastIndexOf('/') + 1);
    return base + 'public-asset.html?id=' + assetCode;
  },

  /* Generate QR code in a container element */
  generate: function(containerId, assetCode, size) {
    size = size || 180;
    var container = document.getElementById(containerId);
    if (!container) return null;

    var url = this.getPublicUrl(assetCode);
    container.innerHTML = '';

    if (typeof QRCode !== 'undefined') {
      try {
        new QRCode(container, {
          text: url,
          width: size,
          height: size,
          colorDark: '#0F172A',
          colorLight: '#FFFFFF',
          correctLevel: QRCode.CorrectLevel.M
        });
      } catch (err) {
        console.error('QR Generate Error:', err);
        container.innerHTML = '<div style="padding:20px;text-align:center;color:var(--text-muted);font-size:12px;">QR generation failed</div>';
      }
    } else {
      container.innerHTML = '<div style="padding:20px;text-align:center;color:var(--text-muted);font-size:12px;">QR library loading...</div>';
    }

    return url;
  },

  /* Get QR as data URL for download */
  toDataURL: function(assetCode, size, callback) {
    size = size || 300;
    var url = this.getPublicUrl(assetCode);

    /* Create hidden temp element */
    var temp = document.createElement('div');
    temp.id = 'qr_temp_' + Date.now();
    temp.style.position = 'absolute';
    temp.style.left = '-9999px';
    temp.style.top = '-9999px';
    document.body.appendChild(temp);

    if (typeof QRCode === 'undefined') {
      document.body.removeChild(temp);
      callback(null);
      return;
    }

    try {
      new QRCode(temp, {
        text: url,
        width: size,
        height: size,
        colorDark: '#0F172A',
        colorLight: '#FFFFFF',
        correctLevel: QRCode.CorrectLevel.M
      });

      /* Wait for rendering */
      setTimeout(function() {
        var canvas = temp.querySelector('canvas');
        var img = temp.querySelector('img');
        var dataUrl = null;

        if (canvas) {
          try { dataUrl = canvas.toDataURL('image/png'); } catch(e) {}
        } else if (img && img.src) {
          dataUrl = img.src;
        }

        if (temp.parentNode) document.body.removeChild(temp);
        callback(dataUrl);
      }, 600);
    } catch (err) {
      if (temp.parentNode) document.body.removeChild(temp);
      callback(null);
    }
  },

  /* Download QR as PNG file */
  download: function(assetCode) {
    var self = this;
    this.toDataURL(assetCode, 400, function(dataUrl) {
      if (!dataUrl) {
        Toast.error('Error', 'Could not generate QR code.');
        return;
      }

      var link = document.createElement('a');
      link.download = 'QR-' + assetCode + '.png';
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      Toast.success('Downloaded', 'QR code for ' + assetCode + ' saved!');
    });
  },

  /* Copy public link to clipboard */
  copyLink: function(assetCode) {
    var url = this.getPublicUrl(assetCode);
    Utils.copyText(url).then(function() {
      Toast.success('Copied', 'Public link copied to clipboard!');
    });
  },

  /* Open public page in new tab */
  openPublicPage: function(assetCode) {
    var url = this.getPublicUrl(assetCode);
    window.open(url, '_blank');
  }
};

/* ---------- Load QRCode.js from cdnjs ---------- */
(function loadQRCodeLib() {
  if (typeof QRCode !== 'undefined') return;

  var script = document.createElement('script');
  script.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js';
  script.async = false; /* Load synchronously to be ready when needed */
  script.onload = function() {
    console.log('QRCode.js library loaded successfully.');
  };
  script.onerror = function() {
    console.warn('QRCode.js library failed to load from CDN. QR features will be unavailable.');
    /* Try alternate CDN */
    var fallback = document.createElement('script');
    fallback.src = 'https://cdn.jsdelivr.net/npm/qrcodejs2@0.0.2/qrcode.min.js';
    fallback.async = false;
    fallback.onerror = function() {
      console.warn('Fallback QR library also failed.');
    };
    document.head.appendChild(fallback);
  };
  document.head.appendChild(script);
})();