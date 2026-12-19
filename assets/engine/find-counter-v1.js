(function () {
  'use strict';
  window.FFFindCounter = function (root, input, totalNode, previous, next, reset, read) {
    const nav = input.closest('.ff-nav');
    const action = document.createElement('div');
    action.className = 'ff-counter-action';
    // Halley 19 Dec ("way too much of a gap"): the action sits under the question, not on its own row below the pager.
    // Halley 19 Dec 1 pm: the buttons look alike, stay in one place and sit at the far right, on one line.
    const row = root.querySelector('.ff-row'), copy = root.querySelector('.ff-copy');
    if (row) { action.classList.add('ff-act'); row.append(action); } else if (copy) copy.append(action); else nav.after(action);
    if (!document.getElementById('ff-act-css')) {
      const css = document.createElement('style'); css.id = 'ff-act-css';
      css.textContent = '#fr-sur .ff-row>.ff-act{grid-column:3;grid-row:1;align-self:center;width:13em;margin:0;display:flex;flex-direction:column;gap:8px;min-height:0}' +
        '#fr-sur .ff-row>.ff-act>#ff-read,#fr-sur .ff-row>.ff-act>#ff-reveal,#fr-sur .ff-row>.ff-act>#fr-sur-next{box-sizing:border-box;width:100%;min-height:48px;margin:0;padding:0 14px;display:flex;align-items:center;justify-content:center;gap:8px;border:0;border-radius:10px;background:#efcb72;color:#2a1a2c;font:700 16px/1.2 system-ui,sans-serif;text-decoration:none;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer}' +
        '#fr-sur .ff-row>.ff-act>[hidden]{display:none!important}' +
        '#fr-sur .ff-row>.ff-act>*:hover{background:#f6d98f}#fr-sur .ff-row>.ff-act>*:focus-visible{outline:3px solid #ffe0a4;outline-offset:3px}' +
        '@media(max-width:980px){#fr-sur .ff-row>.ff-act{grid-column:1;grid-row:2;justify-self:center}}' +
        '@media(max-width:680px){#fr-sur .ff-row>.ff-act{width:100%}}';
      document.head.append(css);
    }
    action.append(read, reset);
    let total = 0;
    let index = 0;
    let navigate;
    function setPosition() {
      input.value = String(total - index);
      previous.disabled = index === 0;
      next.disabled = index === total;
      reset.hidden = index !== total;
      read.hidden = index === total;
    }
    function submit(report) {
      const value = input.value.trim();
      const remaining = Number(value);
      if (/^\d+$/.test(value) && remaining <= total) {
        if (total - remaining !== index) navigate(total - remaining);
        setPosition();
        return true;
      }
      if (report) {
        input.setCustomValidity('Enter a whole number from 0 to ' + total + '.');
        input.reportValidity();
      }
      return false;
    }
    input.onfocus = () => input.select();
    input.oninput = () => input.setCustomValidity('');
    input.onkeydown = event => {
      if (event.key === 'Enter') {
        event.preventDefault();
        submit(true);
      } else if (event.key === 'Escape') {
        input.setCustomValidity('');
        setPosition();
      }
    };
    input.onblur = () => {
      submit(false);
      setPosition();
      input.setCustomValidity('');
    };
    function primary(links) {
      const anchor = links.find(a => a?.getAttribute('href'));
      if (!anchor) return null;
      const href = anchor.getAttribute('href');
      let text = anchor.textContent.trim();
      if (/view=stories/.test(href)) text = 'Read the story';
      if (/view=papers/.test(href)) text = 'Read the article';
      if (/view=records/.test(href)) text = 'Open the record';
      if (/photo=|view=album/.test(href)) text = 'See the photo';
      if (/^wheel\.html\?person=/.test(href)) text = 'See on the Wheel';
      if (/^storymap\.html/.test(href) && !/Timeline|map/i.test(text)) {
        text = /view=timeline/.test(href) ? 'Open the Timeline' : 'Open the map';
      }
      if (text.length > 22) text = 'Take a look';   // one short line in the fixed button
      return {href, text: text || 'Take a look', story: anchor.dataset.fr};
    }
    function target(links) {
      const destination = primary(links);
      read.removeAttribute('data-fr');
      read.onclick = null;
      if (destination) {
        read.href = destination.href;
        read.textContent = destination.text + ' →';
        if (destination.story) read.dataset.fr = destination.story;
      } else {
        read.removeAttribute('href');
        read.textContent = '';
      }
      read.hidden = index === total || !destination;
    }
    function clue(reveal) {
      read.removeAttribute('data-fr');
      read.removeAttribute('href');
      read.onclick = null;
      read.hidden = true;
      action.prepend(reveal);
    }
    return {
      deal(length, show) {
        total = length - 1;
        navigate = show;
        totalNode.textContent = total;
        input.maxLength = String(total).length;
        input.setAttribute('aria-label', 'Finds remaining, 0 to ' + total + '. Press Enter to go.');
      },
      show(position) {
        index = position;
        setPosition();
      },
      target,
      clue
    };
  };
})();
