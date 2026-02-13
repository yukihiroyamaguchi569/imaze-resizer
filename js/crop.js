(function () {
  var cropFileInput = document.getElementById('crop-file-input');
  var cropUploadBtn = document.getElementById('crop-upload-btn');
  var cropWidthInput = document.getElementById('crop-width');
  var cropHeightInput = document.getElementById('crop-height');
  var cropDoBtn = document.getElementById('crop-do-btn');
  var cropDownloadBtn = document.getElementById('crop-download-btn');
  var cropPreview = document.getElementById('crop-preview');
  var cropOverlayContainer = document.getElementById('crop-overlay-container');
  var cropPreviewImg = document.getElementById('crop-preview-img');
  var cropOverlay = document.getElementById('crop-overlay');

  var cropImage = null;
  var cropObjectUrl = null;
  var cropX = 0;
  var cropY = 0;
  var cropW = 200;
  var cropH = 200;
  var croppedBlob = null;
  var isCropped = false;
  var dragStart = null;
  var cropOriginalFileName = '';

  var HANDLES = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'];

  function revokeCropUrl() {
    if (cropObjectUrl) {
      URL.revokeObjectURL(cropObjectUrl);
      cropObjectUrl = null;
    }
  }

  function getCropFormat() {
    var r = document.querySelector('input[name="crop-format"]:checked');
    return r ? r.value : 'png';
  }

  function updateOverlaySize() {
    if (!cropOverlay || !cropPreviewImg || !cropImage) return;
    var rect = cropPreviewImg.getBoundingClientRect();
    var scaleX = rect.width / cropPreviewImg.naturalWidth;
    var scaleY = rect.height / cropPreviewImg.naturalHeight;
    cropOverlay.style.left = (cropX * scaleX) + 'px';
    cropOverlay.style.top = (cropY * scaleY) + 'px';
    cropOverlay.style.width = (cropW * scaleX) + 'px';
    cropOverlay.style.height = (cropH * scaleY) + 'px';
  }

  function clampCropRegion() {
    if (!cropImage) return;
    var nw = cropImage.naturalWidth;
    var nh = cropImage.naturalHeight;
    cropW = Math.max(1, Math.min(cropW, nw));
    cropH = Math.max(1, Math.min(cropH, nh));
    cropX = Math.max(0, Math.min(cropX, nw - cropW));
    cropY = Math.max(0, Math.min(cropY, nh - cropH));
    if (cropWidthInput) cropWidthInput.value = cropW;
    if (cropHeightInput) cropHeightInput.value = cropH;
  }

  function showCroppedResult(blob) {
    croppedBlob = blob;
    isCropped = true;
    revokeCropUrl();
    cropObjectUrl = URL.createObjectURL(blob);
    cropPreviewImg.src = cropObjectUrl;
    cropPreviewImg.onload = function () {
      cropOverlay.style.display = 'none';
      cropDoBtn.disabled = true;
      cropDownloadBtn.disabled = false;
    };
  }

  function loadCropImage(file) {
    if (!file || !file.type.match(/^image\//)) {
      alert('画像ファイルを選択してください');
      return;
    }
    revokeCropUrl();
    var url = URL.createObjectURL(file);
    cropObjectUrl = url;
    cropOriginalFileName = file.name || '';
    isCropped = false;
    croppedBlob = null;
    var placeholder = cropPreview && cropPreview.querySelector('.crop-preview-placeholder');
    if (placeholder) placeholder.hidden = true;
    if (cropOverlayContainer) cropOverlayContainer.hidden = false;
    if (cropPreviewImg) {
      cropPreviewImg.src = url;
      cropPreviewImg.onload = function () {
        cropImage = cropPreviewImg;
        var nw = cropPreviewImg.naturalWidth;
        var nh = cropPreviewImg.naturalHeight;
        cropW = Math.max(1, Math.round(nw * 2 / 3));
        cropH = Math.max(1, Math.round(nh * 2 / 3));
        cropX = Math.round((nw - cropW) / 2);
        cropY = Math.round((nh - cropH) / 2);
        if (cropWidthInput) cropWidthInput.value = cropW;
        if (cropHeightInput) cropHeightInput.value = cropH;
        cropDoBtn.disabled = false;
        cropDownloadBtn.disabled = true;
        if (cropOverlay) cropOverlay.style.display = '';
        updateOverlaySize();
      };
      cropPreviewImg.onerror = function () {
        URL.revokeObjectURL(url);
        cropObjectUrl = null;
        alert('画像の読み込みに失敗しました');
      };
    }
  }

  function applyResizeByHandle(handle, dx, dy, start) {
    var nw = cropImage.naturalWidth;
    var nh = cropImage.naturalHeight;
    if (handle === 'e') {
      cropW = Math.max(1, Math.min(nw - cropX, Math.round(start.cropW + dx)));
    } else if (handle === 'w') {
      var newX = Math.max(0, Math.min(cropX + cropW - 1, Math.round(start.cropX + dx)));
      cropW = cropX + cropW - newX;
      cropX = newX;
    } else if (handle === 's') {
      cropH = Math.max(1, Math.min(nh - cropY, Math.round(start.cropH + dy)));
    } else if (handle === 'n') {
      var newY = Math.max(0, Math.min(cropY + cropH - 1, Math.round(start.cropY + dy)));
      cropH = cropY + cropH - newY;
      cropY = newY;
    } else if (handle === 'se') {
      cropW = Math.max(1, Math.min(nw - cropX, Math.round(start.cropW + dx)));
      cropH = Math.max(1, Math.min(nh - cropY, Math.round(start.cropH + dy)));
    } else if (handle === 'sw') {
      var newX = Math.max(0, Math.min(cropX + cropW - 1, Math.round(start.cropX + dx)));
      cropW = cropX + cropW - newX;
      cropX = newX;
      cropH = Math.max(1, Math.min(nh - cropY, Math.round(start.cropH + dy)));
    } else if (handle === 'ne') {
      cropW = Math.max(1, Math.min(nw - cropX, Math.round(start.cropW + dx)));
      var newY = Math.max(0, Math.min(cropY + cropH - 1, Math.round(start.cropY + dy)));
      cropH = cropY + cropH - newY;
      cropY = newY;
    } else if (handle === 'nw') {
      var newX = Math.max(0, Math.min(cropX + cropW - 1, Math.round(start.cropX + dx)));
      cropW = cropX + cropW - newX;
      cropX = newX;
      var newY = Math.max(0, Math.min(cropY + cropH - 1, Math.round(start.cropY + dy)));
      cropH = cropY + cropH - newY;
      cropY = newY;
    }
    if (cropWidthInput) cropWidthInput.value = cropW;
    if (cropHeightInput) cropHeightInput.value = cropH;
  }

  function bindCropOverlay(imgEl, overlayEl) {
    HANDLES.forEach(function (h) {
      var handleEl = document.createElement('div');
      handleEl.className = 'crop-handle';
      handleEl.setAttribute('data-handle', h);
      overlayEl.appendChild(handleEl);
    });

    function getScale() {
      var rect = imgEl.getBoundingClientRect();
      return {
        x: rect.width / imgEl.naturalWidth,
        y: rect.height / imgEl.naturalHeight
      };
    }

    overlayEl.addEventListener('mousedown', function (e) {
      if (e.button !== 0 || !cropImage || isCropped) return;
      if (e.target.classList && e.target.classList.contains('crop-handle')) return;
      e.preventDefault();
      dragStart = {
        mode: 'move',
        clientX: e.clientX,
        clientY: e.clientY,
        cropX: cropX,
        cropY: cropY
      };
    });

    overlayEl.addEventListener('mousedown', function (e) {
      if (e.button !== 0 || !cropImage || isCropped) return;
      if (!e.target.classList || !e.target.classList.contains('crop-handle')) return;
      e.preventDefault();
      e.stopPropagation();
      dragStart = {
        mode: 'resize',
        handle: e.target.getAttribute('data-handle'),
        clientX: e.clientX,
        clientY: e.clientY,
        cropX: cropX,
        cropY: cropY,
        cropW: cropW,
        cropH: cropH
      };
    }, true);

    document.addEventListener('mousemove', function (e) {
      if (!dragStart || !cropImage) return;
      var scale = getScale();
      var dx = (e.clientX - dragStart.clientX) / scale.x;
      var dy = (e.clientY - dragStart.clientY) / scale.y;
      if (dragStart.mode === 'move') {
        cropX = Math.max(0, Math.min(cropImage.naturalWidth - cropW, Math.round(dragStart.cropX + dx)));
        cropY = Math.max(0, Math.min(cropImage.naturalHeight - cropH, Math.round(dragStart.cropY + dy)));
      } else {
        applyResizeByHandle(dragStart.handle, dx, dy, dragStart);
      }
      updateOverlaySize();
    });

    document.addEventListener('mouseup', function () {
      dragStart = null;
    });
  }

  function doCrop() {
    if (!cropImage || isCropped) return;
    clampCropRegion();
    var canvas = document.createElement('canvas');
    canvas.width = cropW;
    canvas.height = cropH;
    var ctx = canvas.getContext('2d');
    ctx.drawImage(cropImage, cropX, cropY, cropW, cropH, 0, 0, cropW, cropH);
    var format = getCropFormat();
    var mime = format === 'jpeg' ? 'image/jpeg' : 'image/png';
    canvas.toBlob(function (blob) {
      if (blob) showCroppedResult(blob);
    }, mime, format === 'jpeg' ? 0.92 : undefined);
  }

  function downloadCrop() {
    if (!croppedBlob) return;
    var format = getCropFormat();
    var ext = format === 'jpeg' ? 'jpg' : 'png';
    var base = cropOriginalFileName ? cropOriginalFileName.replace(/\.[^.]+$/, '') : 'cropped';
    var filename = base + '-cropped.' + ext;
    var url = URL.createObjectURL(croppedBlob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (cropUploadBtn && cropFileInput) {
    cropUploadBtn.addEventListener('click', function () { cropFileInput.click(); });
    cropFileInput.addEventListener('change', function () {
      var file = cropFileInput.files[0];
      if (file) loadCropImage(file);
    });
  }

  if (cropWidthInput) {
    cropWidthInput.addEventListener('change', function () {
      var v = parseInt(this.value, 10);
      if (!isNaN(v) && v >= 1) {
        cropW = cropImage ? Math.min(v, cropImage.naturalWidth) : v;
        if (cropImage) clampCropRegion();
        updateOverlaySize();
      }
    });
  }
  if (cropHeightInput) {
    cropHeightInput.addEventListener('change', function () {
      var v = parseInt(this.value, 10);
      if (!isNaN(v) && v >= 1) {
        cropH = cropImage ? Math.min(v, cropImage.naturalHeight) : v;
        if (cropImage) clampCropRegion();
        updateOverlaySize();
      }
    });
  }

  if (cropDoBtn) cropDoBtn.addEventListener('click', doCrop);
  if (cropDownloadBtn) cropDownloadBtn.addEventListener('click', downloadCrop);

  if (cropPreviewImg && cropOverlay) bindCropOverlay(cropPreviewImg, cropOverlay);

  window.addEventListener('resize', function () {
    if (cropImage && !isCropped) updateOverlaySize();
  });
})();
