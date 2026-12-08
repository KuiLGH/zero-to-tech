'use strict';

// 第一部分：生成学习卡片。阅读顺序是查找元素 → 定义函数 → 绑定事件。
const cardForm = document.querySelector('#card-form');
const nameInput = document.querySelector('#learner-name');
const cardMessage = document.querySelector('#card-message');

function createCardMessage(name) {
  // name 是参数。模板字符串把 ${name} 的位置替换为传进来的名字。
  return `你好，${name}！你的 HTML 学习卡片已生成。`;
}

function handleCardSubmit(event) {
  // 表单默认会提交并导航。这次只更新当前页面，所以阻止默认行为。
  event.preventDefault();
  const name = nameInput.value.trim();

  // required 会拦下空框。trim 后再检查，可以处理只有空格的输入。
  if (name === '') {
    cardMessage.textContent = '请你输入一个名字。';
    nameInput.focus();
    return;
  }

  // textContent 将输入当作普通文字显示，即使名字里包含尖括号。12321312
  cardMessage.textContent = createCardMessage(name);
}

// 点击提交按钮和在输入框里按 Enter，都会触发 submit。
cardForm.addEventListener('submit', handleCardSubmit);

// 第二部分：源码对照面板。先读上面的卡片交互，再来阅读以下代码。
const sourceButtons = document.querySelectorAll('[data-example]');
const sourceFilename = document.querySelector('#source-filename');
const sourceView = document.querySelector('#source-view');
const sourceCode = document.querySelector('#source-code');
const sourceNote = document.querySelector('#source-note');
const sourceFeedback = document.querySelector('#source-feedback');
const sourceFile = document.querySelector('#source-file');

let displayedCode = '';
let sourceVersion = 0;

function readElementMarkup(element) {
  // outerHTML 返回浏览器中的元素和子元素。按结束标签的缩进左移整个片段。
  const lines = element.outerHTML.split('\n');
  const indent = lines.at(-1).match(/^\s*/)[0];

  return lines.map((line) => {
    return line.startsWith(indent) ? line.slice(indent.length) : line;
  }).join('\n');
}

function readCodeBlock(id, indent = '') {
  const code = document.getElementById(id).textContent;
  return code.trimEnd().replace(/^\n/, '').replace(/^ {4}/gm, indent);
}

// 对象把每个按钮和它的文件名、阅读线索及取代码的函数连在一起。
const examples = {
  html: {
    title: 'index.html · 表单',
    note: '从 for 找到同名 id，再找 type="submit"。此片段来自浏览器 DOM，属性的排版可能与文件略有不同。',
    read: () => readElementMarkup(cardForm),
  },
  cssAttribute: {
    title: 'index.html · style 属性',
    note: '这段 DOM 里的 style 属性定义了提示框的强调色。试着在文件中把 #5143d8 改成 #0b815a，再刷新、展开提示。',
    read: () => readElementMarkup(document.querySelector('#inline-hint')),
  },
  cssInline: {
    title: 'index.html · <style>',
    note: '展开提示，再读 .inline-hint。线条颜色通过 var() 取自提示段落的行内 style 属性。',
    read: () => `<style>\n${readCodeBlock('inline-styles', '  ')}\n</style>`,
  },
  cssExternal: {
    title: 'styles.css · .card-result',
    note: '这是外部 CSS 的课堂摘录。用「打开本地源码」读编辑后的文件，对照生成结果区域。',
    read: () => readCodeBlock('external-css-example'),
  },
  jsInline: {
    title: 'index.html · <script>',
    note: '点击「展开提示」，观察函数怎样读取 hidden、更新状态，并同步按钮文案。',
    read: () => `<script>\n${readCodeBlock('inline-script', '  ')}\n</script>`,
  },
  jsExternal: {
    title: 'app.js · 生成卡片',
    note: '先读响应 submit 的 handleCardSubmit，再顺着 createCardMessage 找到按钮点击后的输出。',
    read: () => [createCardMessage, handleCardSubmit].map((fn) => fn.toString()).join('\n\n'),
  },
};

// 简单的语法着色规则。命名分组用于区分注释、字符串、标签和数字。
const tokenPattern = /(?<comment><!--.*?-->|\/\*.*?\*\/|\/\/.*$)|(?<string>"[^"]*"|'[^']*'|`[^`]*`)|(?<keyword><\/?[\w-]+|\b(?:const|let|function|return|if|true|false)\b)|(?<number>#[\da-fA-F]{3,8}\b|\b\d+(?:\.\d+)?(?:rem|px|%)?)/g;

function buildCodeLine(line) {
  const row = document.createElement('span');
  row.className = 'code-line';
  let cursor = 0;

  for (const match of line.matchAll(tokenPattern)) {
    row.append(line.slice(cursor, match.index));

    const token = document.createElement('span');
    const kind = Object.keys(match.groups).find((key) => match.groups[key] !== undefined);
    token.className = `token-${kind}`;
    token.textContent = match[0];
    row.append(token);
    cursor = match.index + match[0].length;
  }

  row.append(line.slice(cursor));
  return row;
}

function showSource(title, note, code, activeExample) {
  sourceVersion += 1;
  displayedCode = code;
  sourceFilename.textContent = title;
  sourceNote.textContent = note;
  sourceFeedback.textContent = '';

  // 逐行创建文本节点，让 HTML 和 JS 在面板里显示为代码。
  const rows = document.createDocumentFragment();
  const lines = code.split(/\r\n?|\n/);
  for (const [index, line] of lines.entries()) {
    if (index > 0) rows.append('\n');
    rows.append(buildCodeLine(line));
  }
  sourceCode.replaceChildren(rows);
  sourceView.scrollTop = 0;
  sourceView.scrollLeft = 0;

  for (const button of sourceButtons) {
    button.setAttribute('aria-pressed', String(button.dataset.example === activeExample));
  }
}

function showExample(key) {
  const example = examples[key];
  showSource(example.title, example.note, example.read(), key);
}

for (const button of sourceButtons) {
  button.addEventListener('click', () => showExample(button.dataset.example));
}

showExample('html');

// File.text() 读取学生亲自选中的文件。这里把内容展示为文本，无需开启服务器。
document.querySelector('#open-source').addEventListener('click', () => sourceFile.click());

sourceFile.addEventListener('change', async () => {
  const file = sourceFile.files[0];
  if (!file) return;

  sourceFile.value = '';
  const pendingVersion = ++sourceVersion;

  try {
    const code = await file.text();
    // 如果读取过程中已切换示例或选了另一份文件，就保留较新的选择。
    if (pendingVersion !== sourceVersion) return;

    showSource(file.name, '正在查看你选中的文件全文。点上方按钮可回到课堂示例。', code);
  } catch {
    if (pendingVersion === sourceVersion) {
      sourceFeedback.textContent = '文件读取失败，请重新选择。';
    }
  }
});

async function copyText(text, element, feedback) {
  try {
    await navigator.clipboard.writeText(text);
    feedback.textContent = '已复制';
  } catch {
    // 剪贴板可能需要权限。先选中文字，学生可以按 Ctrl+C 手动复制。
    window.getSelection().selectAllChildren(element);
    feedback.textContent = '已选中文字，请按 Ctrl+C。';
  }
}

document.querySelector('#copy-code').addEventListener('click', () => {
  copyText(displayedCode, sourceCode, sourceFeedback);
});

const aiPrompt = document.querySelector('#ai-prompt');
const promptFeedback = document.querySelector('#prompt-feedback');

document.querySelector('#copy-prompt').addEventListener('click', () => {
  copyText(aiPrompt.textContent.trim(), aiPrompt, promptFeedback);
});
