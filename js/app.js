(function () {
  var currentImage = null;
  var previewContainer = document.getElementById('preview');
  var uploadPreviewEl = document.getElementById('upload-preview');
  var downloadAllBtn = document.getElementById('download-all-btn');
  var dropZone = document.getElementById('drop-zone');
  var fileInput = document.getElementById('file-input');
  var outputFormatPng = document.getElementById('output-png');
  var outputFormatIco = document.getElementById('output-ico');
  var generatedItems = [];

  function switchTab(panelId) {
    var tabs = document.querySelectorAll('.tab-btn');
    var panels = document.querySelectorAll('.tab-panel');
    tabs.forEach(function (t) {
      t.classList.toggle('active', t.id === 'tab-' + panelId);
      t.setAttribute('aria-selected', t.classList.contains('active'));
    });
    panels.forEach(function (p) {
      var isActive = p.id === 'panel-' + panelId;
      p.classList.toggle('active', isActive);
      p.hidden = !isActive;
    });
  }

  var tabResize = document.getElementById('tab-resize');
  var tabCrop = document.getElementById('tab-crop');
  if (tabResize) tabResize.addEventListener('click', function () { switchTab('resize'); });
  if (tabCrop) tabCrop.addEventListener('click', function () { switchTab('crop'); });

  var PRESETS = [
    { id: 'favicon', label: 'Favicon', sizes: [16, 32], forceIco: true },
    { id: '16', label: '16×16', sizes: [16], forceIco: false },
    { id: '32', label: '32×32', sizes: [32], forceIco: false },
    { id: '48', label: '48×48', sizes: [48], forceIco: false },
    { id: '128', label: '128×128', sizes: [128], forceIco: false },
    { id: 'apple-touch', label: 'Apple Touch 180', sizes: [180], forceIco: false },
    { id: '152', label: '152×152', sizes: [152], forceIco: false },
    { id: '192', label: '192×192', sizes: [192], forceIco: false },
    { id: '512', label: '512×512', sizes: [512], forceIco: false }
  ];

  function resizeToBlob(img, width, height) {
    var canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    var ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0, width, height);
    return new Promise(function (resolve) {
      canvas.toBlob(resolve, 'image/png');
    });
  }

  function downloadBlob(blob, filename) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  function addPreviewItem(label, blob, filename) {
    generatedItems.push({ blob: blob, filename: filename });
    if (downloadAllBtn) downloadAllBtn.disabled = false;
    var url = URL.createObjectURL(blob);
    var wrap = document.createElement('div');
    wrap.className = 'preview-item';
    var img = document.createElement('img');
    img.src = url;
    img.alt = label;
    var span = document.createElement('span');
    span.className = 'preview-label';
    span.textContent = label;
    var link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.textContent = 'ダウンロード';
    link.className = 'preview-download';
    wrap.appendChild(img);
    wrap.appendChild(span);
    wrap.appendChild(link);
    previewContainer.appendChild(wrap);
  }

  function clearPreview() {
    generatedItems = [];
    if (downloadAllBtn) downloadAllBtn.disabled = true;
    var links = previewContainer.querySelectorAll('.preview-item a[href^="blob:"]');
    for (var i = 0; i < links.length; i++) {
      URL.revokeObjectURL(links[i].href);
    }
    var imgs = previewContainer.querySelectorAll('.preview-item img');
    for (var j = 0; j < imgs.length; j++) {
      if (imgs[j].src && imgs[j].src.indexOf('blob:') === 0) URL.revokeObjectURL(imgs[j].src);
    }
    previewContainer.innerHTML = '';
  }

  function updateUploadPreview(imageUrl) {
    if (!uploadPreviewEl) return;
    uploadPreviewEl.innerHTML = '';
    uploadPreviewEl.classList.remove('has-image');
    if (imageUrl) {
      var img = document.createElement('img');
      img.src = imageUrl;
      img.alt = 'アップロードした画像';
      uploadPreviewEl.appendChild(img);
      uploadPreviewEl.classList.add('has-image');
    } else {
      var placeholder = document.createElement('span');
      placeholder.className = 'upload-preview-placeholder';
      placeholder.textContent = '画像を選択するとここに表示されます';
      uploadPreviewEl.appendChild(placeholder);
    }
  }

  function getOutputFormat() {
    return outputFormatIco && outputFormatIco.checked ? 'ico' : 'png';
  }

  function runPreset(preset) {
    if (!currentImage) {
      alert('画像を選択してください');
      return;
    }
    var useIco = preset.forceIco || getOutputFormat() === 'ico';
    var sizes = preset.sizes;
    clearPreview();

    if (preset.forceIco && sizes.length >= 1) {
      Promise.all(
        sizes.map(function (s) {
          return resizeToBlob(currentImage, s, s).then(function (blob) {
            return { width: s, height: s, pngBlob: blob };
          });
        })
      )
        .then(function (entries) {
          return window.IcoBuilder.buildIco(entries).then(function (icoBlob) {
            return { icoBlob: icoBlob, entries: entries };
          });
        })
        .then(function (result) {
          addPreviewItem('favicon.ico', result.icoBlob, 'favicon.ico');
        })
        .catch(function (err) {
          console.error(err);
          alert('生成に失敗しました');
        });
      return;
    }

    if (useIco && sizes.length === 1) {
      var s = sizes[0];
      resizeToBlob(currentImage, s, s)
        .then(function (pngBlob) {
          return window.IcoBuilder.buildIco([
            { width: s, height: s, pngBlob: pngBlob }
          ]);
        })
        .then(function (icoBlob) {
          addPreviewItem(sizes[0] + '×' + sizes[0] + ' (ICO)', icoBlob, 'icon-' + sizes[0] + '.ico');
        })
        .catch(function (err) {
          console.error(err);
          alert('生成に失敗しました');
        });
      return;
    }

    sizes.forEach(function (s) {
      resizeToBlob(currentImage, s, s).then(function (blob) {
        addPreviewItem(s + '×' + s, blob, 'icon-' + s + 'x' + s + '.png');
      });
    });
  }

  function runCustomSize() {
    if (!currentImage) {
      alert('画像を選択してください');
      return;
    }
    var w = parseInt(document.getElementById('custom-width').value, 10);
    var h = parseInt(document.getElementById('custom-height').value, 10);
    if (!w || w < 1 || !h || h < 1) {
      alert('幅・高さに 1 以上の数値を入力してください');
      return;
    }
    var useIco = getOutputFormat() === 'ico';
    clearPreview();
    resizeToBlob(currentImage, w, h).then(function (pngBlob) {
      if (useIco) {
        return window.IcoBuilder.buildIco([
          { width: w, height: h, pngBlob: pngBlob }
        ]).then(function (icoBlob) {
          addPreviewItem(w + '×' + h + ' (ICO)', icoBlob, 'icon-' + w + 'x' + h + '.ico');
        });
      } else {
        addPreviewItem(w + '×' + h, pngBlob, 'icon-' + w + 'x' + h + '.png');
      }
    }).catch(function (err) {
      console.error(err);
      alert('生成に失敗しました');
    });
  }

  function loadImage(file) {
    if (!file || !file.type.match(/^image\//)) {
      alert('画像ファイルを選択してください');
      return;
    }
    var url = URL.createObjectURL(file);
    var img = new Image();
    img.onload = function () {
      if (currentImage && currentImage.dataset.url) {
        URL.revokeObjectURL(currentImage.dataset.url);
      }
      currentImage = img;
      currentImage.dataset.url = url;
      dropZone.classList.add('has-image');
      dropZone.querySelector('.drop-text').textContent = '画像を読み込みました: ' + file.name;
      updateUploadPreview(url);
    };
    img.onerror = function () {
      URL.revokeObjectURL(url);
      alert('画像の読み込みに失敗しました');
    };
    img.src = url;
  }

  dropZone.addEventListener('dragover', function (e) {
    e.preventDefault();
    dropZone.classList.add('dragover');
  });
  dropZone.addEventListener('dragleave', function () {
    dropZone.classList.remove('dragover');
  });
  dropZone.addEventListener('drop', function (e) {
    e.preventDefault();
    dropZone.classList.remove('dragover');
    var file = e.dataTransfer && e.dataTransfer.files[0];
    if (file) loadImage(file);
  });
  dropZone.addEventListener('click', function () {
    fileInput.click();
  });
  fileInput.addEventListener('change', function () {
    var file = fileInput.files[0];
    if (file) loadImage(file);
  });

  PRESETS.forEach(function (preset) {
    var btn = document.getElementById('preset-' + preset.id);
    if (btn) {
      btn.addEventListener('click', function () {
        runPreset(preset);
      });
    }
  });

  var customBtn = document.getElementById('custom-resize-btn');
  if (customBtn) {
    customBtn.addEventListener('click', runCustomSize);
  }

  if (downloadAllBtn) {
    downloadAllBtn.addEventListener('click', function () {
      if (generatedItems.length === 0) return;
      generatedItems.forEach(function (item, i) {
        setTimeout(function () {
          downloadBlob(item.blob, item.filename);
        }, i * 200);
      });
    });
  }
})();
