(function () {
  'use strict';
  window.FFFindCounter = function (root, input, totalNode, previous, next, reset, read) {
    const nav = input.closest('.ff-nav');
    const action = document.createElement('div');
    action.className = 'ff-counter-action';
    // Halley 19 Dec ("way too much of a gap"): the action sits under the question, not on its own row below the pager.
    const copy = root.querySelector('.ff-copy');
    if (copy) copy.append(action); else nav.after(action);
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
      if (/view=papers/.test(href)) text = 'Read the newspaper article';
      if (/view=records/.test(href)) text = 'Open the record';
      if (/photo=|view=album/.test(href)) text = 'View the photograph';
      if (/^wheel\.html\?person=/.test(href)) text = 'See the person on the Wheel';
      if (/^storymap\.html/.test(href) && !/Timeline|map/i.test(text)) {
        text = /view=timeline/.test(href) ? 'Open the Timeline' : 'Open the map';
      }
      return {href, text: text || 'Open the discovery', story: anchor.dataset.fr};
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
