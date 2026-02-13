/**
 * 複数の PNG Blob から ICO ファイルのバイナリを生成する
 * ICO 形式: ICONDIR(6) + ICONDIRENTRY(16)×N + 各画像データ
 */
(function (global) {
  function writeUint16LE(buf, offset, value) {
    buf[offset] = value & 0xff;
    buf[offset + 1] = (value >>> 8) & 0xff;
  }
  function writeUint32LE(buf, offset, value) {
    buf[offset] = value & 0xff;
    buf[offset + 1] = (value >>> 8) & 0xff;
    buf[offset + 2] = (value >>> 16) & 0xff;
    buf[offset + 3] = (value >>> 24) >>> 0;
  }

  /**
   * @param {Array<{width: number, height: number, pngBlob: Blob}>} entries
   * @returns {Promise<Blob>} ICO 形式の Blob
   */
  function buildIco(entries) {
    return Promise.all(
      entries.map(function (e) {
        return e.pngBlob.arrayBuffer();
      })
    ).then(function (buffers) {
      var n = entries.length;
      var headerSize = 6 + 16 * n;
      var dataOffset = headerSize;
      var totalSize = headerSize;
      for (var i = 0; i < buffers.length; i++) {
        totalSize += buffers[i].byteLength;
      }
      var out = new Uint8Array(totalSize);
      var view = new DataView(out.buffer);

      // ICONDIR: reserved=0, type=1, count=n
      writeUint16LE(out, 0, 0);
      writeUint16LE(out, 2, 1);
      writeUint16LE(out, 4, n);

      for (var j = 0; j < n; j++) {
        var w = Math.min(255, entries[j].width);
        var h = Math.min(255, entries[j].height);
        if (w === 256) w = 0;
        if (h === 256) h = 0;
        var size = buffers[j].byteLength;
        var off = 6 + j * 16;
        out[off] = w;
        out[off + 1] = h;
        out[off + 2] = 0;   // color count
        out[off + 3] = 0;   // reserved
        writeUint16LE(out, off + 4, 0);   // planes
        writeUint16LE(out, off + 6, 32);  // bpp
        writeUint32LE(out, off + 8, size);
        writeUint32LE(out, off + 12, dataOffset);
        dataOffset += size;
      }

      var pos = headerSize;
      for (var k = 0; k < buffers.length; k++) {
        out.set(new Uint8Array(buffers[k]), pos);
        pos += buffers[k].byteLength;
      }

      return new Blob([out], { type: 'image/x-icon' });
    });
  }

  global.IcoBuilder = { buildIco: buildIco };
})(typeof window !== 'undefined' ? window : this);
