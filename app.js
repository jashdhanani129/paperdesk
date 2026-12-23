const input = document.querySelector('#file-input');
const dropzone = document.querySelector('#dropzone');
const list = document.querySelector('#file-list');
const count = document.querySelector('#file-count');
const runButton = document.querySelector('#convert-button');
const clearButton = document.querySelector('#clear-button');
const browseButton = document.querySelector('#browse-button');
const toast = document.querySelector('#toast');
const heading = document.querySelector('#workspace-heading');
const dropTitle = document.querySelector('#dropzone-title');
const dropHelp = document.querySelector('#dropzone-help');
const session = document.querySelector('#session-state');
const options = document.querySelector('#tool-options');
const themeToggle = document.querySelector('#theme-toggle');
const { PDFDocument, StandardFonts, degrees, rgb } = PDFLib;
const assetBase = new URL('./', document.currentScript?.src || window.location.href);
const pdfJsUrl = new URL('vendor/pdf.min.mjs', assetBase).href;
const pdfWorkerUrl = new URL('vendor/pdf.worker.min.mjs', assetBase).href;
let files = [];
let activeTool = 'image';

const tools = {
  image: {
    title: 'Create a PDF from images',
    drop: 'Drop images here',
    help: 'or select JPG, PNG, or WebP files from your computer',
    browse: 'Choose images',
    action: 'Create PDF',
    accept: 'image/jpeg,image/png,image/webp',
    multiple: true,
    types: ['image/jpeg', 'image/png', 'image/webp'],
  },
  merge: {
    title: 'Merge PDF files',
    drop: 'Drop PDF files here',
    help: 'or select two or more PDF files from your computer',
    browse: 'Choose PDFs',
    action: 'Merge PDFs',
    accept: 'application/pdf,.pdf',
    multiple: true,
    types: ['application/pdf'],
  },
  split: {
    title: 'Extract PDF pages',
    drop: 'Drop one PDF here',
    help: 'or select a PDF file from your computer',
    browse: 'Choose a PDF',
    action: 'Extract pages',
    accept: 'application/pdf,.pdf',
    multiple: false,
    types: ['application/pdf'],
    options:
      '<label for="page-range">PAGES TO EXTRACT</label><input id="page-range" value="1" inputmode="text" placeholder="Example: 1-3, 5" /><small>Use page numbers and ranges, for example: 1-3, 5.</small>',
  },
  organize: {
    title: 'Organize PDF pages',
    drop: 'Drop one PDF here',
    help: 'or select a PDF file from your computer',
    browse: 'Choose a PDF',
    action: 'Save organized PDF',
    accept: 'application/pdf,.pdf',
    multiple: false,
    types: ['application/pdf'],
    options:
      '<label for="page-order">PAGE ORDER</label><input id="page-order" inputmode="text" placeholder="Example: 3, 1, 2 (leave blank to keep order)" /><small>Enter the page order you want. Pages not listed are removed.</small><label for="page-rotation" style="margin-top:10px">ROTATE EVERY OUTPUT PAGE</label><select id="page-rotation"><option value="0">Keep original rotation</option><option value="90">Rotate 90° clockwise</option><option value="180">Rotate 180°</option><option value="270">Rotate 270° clockwise</option></select>',
  },
  compress: {
    title: 'Compress a PDF',
    drop: 'Drop one PDF here',
    help: 'or select a PDF file from your computer',
    browse: 'Choose a PDF',
    action: 'Compress PDF',
    accept: 'application/pdf,.pdf',
    multiple: false,
    types: ['application/pdf'],
    options:
      '<label for="compression-level">COMPRESSION LEVEL</label><select id="compression-level"><option value="0.6">Strong — smallest file</option><option value="0.78" selected>Balanced — recommended</option><option value="0.9">Gentle — clearer images</option></select><small>Pages are converted to images to reduce size. Text selection, links, forms, and searchability will not be kept.</small>',
  },
  watermark: {
    title: 'Watermark a PDF',
    drop: 'Drop one PDF here',
    help: 'or select a PDF file from your computer',
    browse: 'Choose a PDF',
    action: 'Add watermark',
    accept: 'application/pdf,.pdf',
    multiple: false,
    types: ['application/pdf'],
    options:
      '<label for="watermark-text">WATERMARK TEXT</label><input id="watermark-text" value="CONFIDENTIAL" maxlength="80" />',
  },
  numbers: {
    title: 'Add page numbers',
    drop: 'Drop one PDF here',
    help: 'or select a PDF file from your computer',
    browse: 'Choose a PDF',
    action: 'Add page numbers',
    accept: 'application/pdf,.pdf',
    multiple: false,
    types: ['application/pdf'],
    options:
      '<label for="page-number-position">NUMBER POSITION</label><select id="page-number-position"><option value="bottom-center">Bottom center</option><option value="bottom-right">Bottom right</option><option value="top-right">Top right</option></select>',
  },
  'pdf-image': {
    title: 'Convert PDF pages to images',
    drop: 'Drop one PDF here',
    help: 'or select a PDF file from your computer',
    browse: 'Choose a PDF',
    action: 'Download images',
    accept: 'application/pdf,.pdf',
    multiple: false,
    types: ['application/pdf'],
  },
};

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove('show'), 4200);
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1048576).toFixed(1)} MB`;
}

function isPdfFile(file) {
  return file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
}

function isImageFile(file) {
  return tools.image.types.includes(file.type) || /\.(jpe?g|png|webp)$/i.test(file.name);
}

function current() {
  return tools[activeTool];
}

function renderFiles() {
  count.textContent = files.length;
  runButton.disabled = files.length === 0;
  clearButton.hidden = files.length === 0;
  list.innerHTML = '';
  if (!files.length) {
    const empty = document.createElement('li');
    empty.className = 'empty-state';
    empty.textContent = 'Your selected files will appear here.';
    list.append(empty);
    return;
  }
  files.forEach((file, index) => {
    const row = document.createElement('li');

    const thumb = document.createElement('span');
    thumb.className = 'file-thumb';
    thumb.textContent = isPdfFile(file) ? 'PDF' : 'IMG';

    const name = document.createElement('span');
    name.className = 'file-name';
    name.title = file.name;
    name.textContent = file.name;

    const size = document.createElement('span');
    size.className = 'file-size';
    size.textContent = formatBytes(file.size);

    const remove = document.createElement('button');
    remove.className = 'remove-file';
    remove.type = 'button';
    remove.setAttribute('aria-label', `Remove ${file.name}`);
    remove.textContent = '×';
    remove.onclick = () => {
      files.splice(index, 1);
      renderFiles();
      session.textContent = files.length
        ? `${files.length} file${files.length === 1 ? '' : 's'} ready`
        : 'Ready when you are';
    };

    row.append(thumb, name, size, remove);
    list.append(row);
  });
}

function updateTool(tool) {
  activeTool = tool;
  const config = current();
  heading.textContent = config.title;
  dropTitle.textContent = config.drop;
  dropHelp.textContent = config.help;
  browseButton.textContent = config.browse;
  runButton.textContent = `${config.action} →`;
  input.accept = config.accept;
  input.multiple = config.multiple;
  options.innerHTML = config.options || '';
  options.hidden = !config.options;
  files = [];
  session.textContent = 'Ready when you are';
  document.querySelectorAll('.tool-card').forEach((card) => {
    const selected = card.dataset.tool === tool;
    card.classList.toggle('selected', selected);
    card.setAttribute('aria-pressed', String(selected));
  });
  renderFiles();
}

function accepts(file) {
  return activeTool === 'image' ? isImageFile(file) : isPdfFile(file);
}

function addFiles(incoming) {
  const incomingList = [...incoming];
  if (!incomingList.length) return;
  const accepted = incomingList.filter(accepts);
  const rejectedCount = incomingList.length - accepted.length;

  if (rejectedCount > 0) {
    showToast(
      activeTool === 'image'
        ? 'Choose JPG, PNG, or WebP images.'
        : 'Choose a PDF file for this tool.',
    );
  } else if (!current().multiple && accepted.length > 1) {
    showToast('This tool accepts one PDF at a time. Using the first file.');
  }

  if (!accepted.length) return;
  if (!current().multiple) {
    files = [accepted[0]];
  } else {
    files.push(...accepted);
  }
  renderFiles();
  session.textContent = `${files.length} file${files.length === 1 ? '' : 's'} ready`;
}

function download(bytes, name, type = 'application/pdf') {
  const url = URL.createObjectURL(new Blob([bytes], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function readPageNumbers(value, pageCount) {
  const result = [];
  for (const part of value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)) {
    const match = part.match(/^(\d+)(?:\s*-\s*(\d+))?$/);
    if (!match) throw new Error('Use page numbers such as 1-3, 5.');
    const start = Number(match[1]);
    const end = Number(match[2] || start);
    if (start < 1 || end < start || end > pageCount) {
      throw new Error(`Choose pages between 1 and ${pageCount}.`);
    }
    for (let page = start; page <= end; page++) result.push(page - 1);
  }
  if (!result.length) throw new Error('Choose at least one page.');
  return result;
}

function requireLocalServer() {
  if (window.location.protocol === 'file:') {
    throw new Error(
      'Open Paperdesk through http://127.0.0.1:4173, not by double-clicking index.html. Run start-paperdesk.cmd first.',
    );
  }
}

async function loadPdf(file) {
  try {
    return await PDFDocument.load(await file.arrayBuffer());
  } catch (error) {
    if (/encrypted/i.test(error?.message || '')) {
      throw new Error(`"${file.name}" is password-protected. Unlock it first and try again.`);
    }
    throw new Error(`Could not read "${file.name}". Make sure it is a valid PDF file.`);
  }
}

async function loadPdfJsDocument(file) {
  const pdfjs = await import(pdfJsUrl);
  pdfjs.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;
  try {
    return await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
  } catch (error) {
    if (error?.name === 'PasswordException') {
      throw new Error(`"${file.name}" is password-protected. Unlock it first and try again.`);
    }
    throw error;
  }
}

async function fileToJpeg(file) {
  const url = URL.createObjectURL(file);
  const canvas = document.createElement('canvas');
  try {
    const image = new Image();
    await new Promise((resolve, reject) => {
      image.onload = resolve;
      image.onerror = () => reject(new Error(`Could not load image "${file.name}".`));
      image.src = url;
    });
    const scale = Math.min(1, 2400 / Math.max(image.width, image.height));
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas is unavailable in this browser.');
    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.9));
    if (!blob) throw new Error(`Failed to process image "${file.name}".`);
    return await blob.arrayBuffer();
  } finally {
    canvas.width = 0;
    canvas.height = 0;
    URL.revokeObjectURL(url);
  }
}

async function imageToPdf() {
  const pdf = await PDFDocument.create();
  for (const file of files) {
    const embedded = await pdf.embedJpg(await fileToJpeg(file));
    const ratio = Math.min(595 / embedded.width, 842 / embedded.height);
    const page = pdf.addPage([595, 842]);
    const width = embedded.width * ratio;
    const height = embedded.height * ratio;
    page.drawImage(embedded, {
      x: (595 - width) / 2,
      y: (842 - height) / 2,
      width,
      height,
    });
  }
  return { bytes: await pdf.save(), name: 'paperdesk-images.pdf' };
}

async function mergePdfs() {
  if (files.length < 2) throw new Error('Choose at least two PDF files to merge.');
  const output = await PDFDocument.create();
  for (const file of files) {
    const source = await loadPdf(file);
    const pages = await output.copyPages(source, source.getPageIndices());
    pages.forEach((page) => output.addPage(page));
  }
  return { bytes: await output.save(), name: 'paperdesk-merged.pdf' };
}

async function extractPages() {
  const source = await loadPdf(files[0]);
  const pages = readPageNumbers(document.querySelector('#page-range').value, source.getPageCount());
  const output = await PDFDocument.create();
  const copied = await output.copyPages(source, pages);
  copied.forEach((page) => output.addPage(page));
  return { bytes: await output.save(), name: 'paperdesk-extract.pdf' };
}

async function organizePages() {
  const source = await loadPdf(files[0]);
  const orderText = document.querySelector('#page-order').value.trim();
  const pageIndexes = orderText
    ? readPageNumbers(orderText, source.getPageCount())
    : source.getPageIndices();
  const output = await PDFDocument.create();
  const copied = await output.copyPages(source, pageIndexes);
  const rotation = Number(document.querySelector('#page-rotation').value);
  copied.forEach((page) => {
    if (rotation) {
      const nextAngle = (((page.getRotation().angle + rotation) % 360) + 360) % 360;
      page.setRotation(degrees(nextAngle));
    }
    output.addPage(page);
  });
  return { bytes: await output.save(), name: 'paperdesk-organized.pdf' };
}

async function compressPdf() {
  requireLocalServer();
  if (!files || files.length === 0) {
    throw new Error('Please select a PDF file.');
  }

  const quality = Number(document.querySelector('#compression-level').value);
  if (Number.isNaN(quality) || quality < 0.1 || quality > 1) {
    throw new Error('Invalid compression quality.');
  }

  const originalSize = files[0].size;
  const source = await loadPdfJsDocument(files[0]);
  const output = await PDFDocument.create();

  try {
    for (let pageNumber = 1; pageNumber <= source.numPages; pageNumber++) {
      const sourcePage = await source.getPage(pageNumber);
      const viewport = sourcePage.getViewport({ scale: 1.0 });
      const canvas = document.createElement('canvas');
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);

      try {
        const context = canvas.getContext('2d');
        if (!context) throw new Error('Canvas is unavailable in this browser.');
        context.fillStyle = '#ffffff';
        context.fillRect(0, 0, canvas.width, canvas.height);

        await sourcePage.render({
          canvasContext: context,
          viewport,
        }).promise;

        const jpegBlob = await new Promise((resolve) => {
          canvas.toBlob(resolve, 'image/jpeg', quality);
        });
        if (!jpegBlob) {
          throw new Error('Failed to compress PDF page.');
        }

        const jpeg = await jpegBlob.arrayBuffer();
        const image = await output.embedJpg(jpeg);
        const page = output.addPage([viewport.width, viewport.height]);
        page.drawImage(image, {
          x: 0,
          y: 0,
          width: viewport.width,
          height: viewport.height,
        });
      } finally {
        canvas.width = 0;
        canvas.height = 0;
      }
    }
  } finally {
    await source.destroy();
  }

  const bytes = await output.save({ useObjectStreams: true });
  const savedPct = Math.round(((originalSize - bytes.length) / Math.max(originalSize, 1)) * 100);
  const message =
    bytes.length < originalSize
      ? `Compressed: ${formatBytes(originalSize)} → ${formatBytes(bytes.length)} (${savedPct}% smaller).`
      : `Done (${formatBytes(bytes.length)}). This PDF was already compact, so try Strong compression for a smaller file.`;

  return {
    bytes,
    name: 'paperdesk-compressed.pdf',
    message,
  };
}

async function watermarkPdf() {
  const source = await loadPdf(files[0]);
  const text = document.querySelector('#watermark-text').value.trim();
  if (!text) throw new Error('Enter watermark text first.');
  const font = await source.embedFont(StandardFonts.HelveticaBold);
  const angleRad = (35 * Math.PI) / 180;

  try {
    source.getPages().forEach((page) => {
      const { width, height } = page.getSize();
      const maxWidth = width * 0.8;
      let size = Math.min(48, width / 8);
      const naturalWidth = font.widthOfTextAtSize(text, size);
      if (naturalWidth > maxWidth) {
        size = (size * maxWidth) / naturalWidth;
      }
      const textWidth = font.widthOfTextAtSize(text, size);
      const x = width / 2 - (textWidth / 2) * Math.cos(angleRad) + (size / 3) * Math.sin(angleRad);
      const y = height / 2 - (textWidth / 2) * Math.sin(angleRad) - (size / 3) * Math.cos(angleRad);
      page.drawText(text, {
        x,
        y,
        size,
        font,
        rotate: degrees(35),
        color: rgb(0.91, 0.31, 0.22),
        opacity: 0.28,
      });
    });
  } catch (error) {
    if (/WinAnsi/i.test(error?.message || '')) {
      throw new Error('Watermark text currently supports standard English/Latin characters only.');
    }
    throw error;
  }

  return { bytes: await source.save(), name: 'paperdesk-watermarked.pdf' };
}

async function numberPages() {
  const source = await loadPdf(files[0]);
  const position = document.querySelector('#page-number-position').value;
  const font = await source.embedFont(StandardFonts.Helvetica);
  const size = 11;

  source.getPages().forEach((page, index) => {
    const { width, height } = page.getSize();
    const text = `${index + 1}`;
    const textWidth = font.widthOfTextAtSize(text, size);
    const x = position === 'bottom-center' ? (width - textWidth) / 2 : width - textWidth - 24;
    const y = position === 'top-right' ? height - 28 : 16;
    page.drawText(text, {
      x,
      y,
      size,
      font,
      color: rgb(0.25, 0.28, 0.31),
    });
  });

  return { bytes: await source.save(), name: 'paperdesk-numbered.pdf' };
}

async function pdfToImages() {
  requireLocalServer();
  const pdfDocument = await loadPdfJsDocument(files[0]);
  const totalPages = pdfDocument.numPages;

  try {
    for (let pageNumber = 1; pageNumber <= totalPages; pageNumber++) {
      const page = await pdfDocument.getPage(pageNumber);
      const viewport = page.getViewport({ scale: 1.5 });
      const canvas = document.createElement('canvas');
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);

      try {
        const context = canvas.getContext('2d');
        if (!context) throw new Error('Canvas is unavailable in this browser.');
        await page.render({ canvasContext: context, viewport }).promise;
        const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
        if (!blob) throw new Error(`Failed to render page ${pageNumber}.`);
        download(blob, `paperdesk-page-${pageNumber}.png`, 'image/png');
        if (pageNumber < totalPages) {
          await new Promise((resolve) => setTimeout(resolve, 150));
        }
      } finally {
        canvas.width = 0;
        canvas.height = 0;
      }
    }
  } finally {
    await pdfDocument.destroy();
  }

  return {
    message: `${totalPages} PNG image${totalPages === 1 ? '' : 's'} downloaded.`,
  };
}

const processors = {
  image: imageToPdf,
  merge: mergePdfs,
  split: extractPages,
  organize: organizePages,
  compress: compressPdf,
  watermark: watermarkPdf,
  numbers: numberPages,
  'pdf-image': pdfToImages,
};

browseButton.onclick = (event) => {
  event.stopPropagation();
  input.click();
};
input.onchange = () => {
  addFiles(input.files);
  input.value = '';
};
clearButton.onclick = () => {
  files = [];
  renderFiles();
  session.textContent = 'Ready when you are';
};

['dragenter', 'dragover'].forEach((eventName) =>
  dropzone.addEventListener(eventName, (event) => {
    event.preventDefault();
    dropzone.classList.add('is-dragging');
  }),
);
['dragleave', 'drop'].forEach((eventName) =>
  dropzone.addEventListener(eventName, (event) => {
    event.preventDefault();
    dropzone.classList.remove('is-dragging');
  }),
);
dropzone.addEventListener('drop', (event) => addFiles(event.dataTransfer.files));
dropzone.addEventListener('click', (event) => {
  if (event.target === input || event.target.closest('button')) return;
  input.click();
});
dropzone.addEventListener('keydown', (event) => {
  if (event.target === dropzone && (event.key === 'Enter' || event.key === ' ')) {
    event.preventDefault();
    input.click();
  }
});

document.querySelectorAll('.tool-card').forEach((card) =>
  card.addEventListener('click', () => {
    updateTool(card.dataset.tool);
    document.querySelector('#workspace').scrollIntoView({ behavior: 'smooth', block: 'center' });
  }),
);

runButton.onclick = async () => {
  if (!files.length) return;
  runButton.disabled = true;
  runButton.textContent = 'Processing locally…';
  session.textContent = 'Working locally';
  try {
    const result = await processors[activeTool]();
    if (result.bytes) download(result.bytes, result.name);
    session.textContent = 'Finished — saved locally';
    showToast(result.message || 'Done. Your processed PDF has been downloaded.');
  } catch (error) {
    console.error(error);
    session.textContent = 'Could not process this file';
    showToast(error.message || 'This PDF could not be processed. Try another file.');
  } finally {
    runButton.disabled = files.length === 0;
    runButton.textContent = `${current().action} →`;
  }
};

function applyTheme(dark) {
  document.body.classList.toggle('dark', dark);
  themeToggle.setAttribute('aria-label', dark ? 'Use light theme' : 'Use dark theme');
}

themeToggle.onclick = () => {
  const dark = !document.body.classList.contains('dark');
  applyTheme(dark);
  localStorage.setItem('paperdesk-theme', dark ? 'dark' : 'light');
};

applyTheme(localStorage.getItem('paperdesk-theme') === 'dark');
updateTool('image');
