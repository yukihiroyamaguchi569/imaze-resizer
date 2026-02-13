(function () {
  var currentImage = null;
  var previewContainer = document.getElementById('preview');
  var dropZone = document.getElementById('drop-zone');
  var fileInput = document.getElementById('file-input');
  var outputFormatPng = document.getElementById('output-png');
  var outputFormatIco = document.getElementById('output-ico');

  var PRESETS = [
    { id: 'favicon', label: 'Favicon', sizes: [16, 32], forceIco: true },
    { id: 'apple-touch', label: 'Apple Touch 180', sizes: [180], forceIco: false },
    { id: '120', label: '120×120', sizes: [120], forceIco: false },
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
    previewContainer.innerHTML = '';
    var items = previewContainer.querySelectorAll('.preview-item img');
    for (var i = 0; i < items.length; i++) {
      if (items[i].src) URL.revokeObjectURL(items[i].src);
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
          downloadBlob(result.icoBlob, 'favicon.ico');
          addPreviewItem('favicon.ico', result.icoBlob, 'favicon.ico');
          result.entries.forEach(function (e, i) {
            addPreviewItem(
              sizes[i] + '×' + sizes[i],
              e.pngBlob,
              'favicon-' + sizes[i] + 'x' + sizes[i] + '.png'
            );
          });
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
          downloadBlob(icoBlob, 'icon-' + sizes[0] + 'x' + sizes[0] + '.ico');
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
        downloadBlob(blob, 'icon-' + s + 'x' + s + '.png');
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
          downloadBlob(icoBlob, 'icon-' + w + 'x' + h + '.ico');
          addPreviewItem(w + '×' + h + ' (ICO)', icoBlob, 'icon-' + w + 'x' + h + '.ico');
        });
      }
      addPreviewItem(w + '×' + h, pngBlob, 'icon-' + w + 'x' + h + '.png');
      downloadBlob(pngBlob, 'icon-' + w + 'x' + h + '.png');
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
})();
