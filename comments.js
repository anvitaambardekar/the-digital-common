'use strict';

const comments = [
  { id: '1', name: 'Maya J.', time: 1, likes: 23, text: 'The two-hours example finally puts words to something I’ve been trying to explain to my parents. Two hours on a group chat helping each other study and two hours scrolling before bed feel completely different.' },
  { id: '2', name: 'hallwaywifi', time: 2, likes: 12, text: 'My school did the mandatory internet safety assembly and then left the reporting form buried three menus deep. The workshop part makes a lot more sense when there’s somewhere for the report to go.' },
  { id: '3', name: 'Tom R.', time: 3, likes: 8, text: 'As a parent I’d be more comfortable with an age minimum if I knew how companies were checking it. I don’t love the idea of uploading my kid’s ID to another app.' },
  { id: '4', name: 'Liv P.', time: 4, likes: 15, text: 'Everyone says just delete the app. OK, who’s going to tell my club that their Instagram story is the only place they announce meeting changes?' },
  { id: '5', name: 'scrolling_instead', time: 5, likes: 10, text: 'Opened this to avoid an assignment. Read the whole thing. Technically an educational use of screen time?' },
  { id: '6', name: 'Devon L.', time: 6, likes: 4, text: 'I’d like to see a teen advisory group publish what the company actually changed after listening to them. Otherwise it’s hard to tell what the group accomplished.' }
];

const exampleReplies = {
  '2': [{ name: 'Ms. Chen', text: 'I teach middle school. The best question we added to our workshop was “Who here can show me where the report button is?” We learned a lot from the silence.' }],
  '4': [{ name: 'Nora S.', text: 'Our club started sending the same announcements by email after someone pointed this out. It took five minutes to set up.' }]
};

const storageKey = 'digital-common-discussion-v1';
const discussion = document.querySelector('#discussion');
const list = document.querySelector('#comment-list');
const sort = document.querySelector('#sort');
const status = document.querySelector('#comment-status');
let state = { liked: [], replies: {}, sort: 'top' };

try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  if (saved && Array.isArray(saved.liked) && saved.replies) state = saved;
} catch {
  // The discussion also works when browser storage is unavailable.
}

function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function button(text) {
  const node = element('button', text);
  node.type = 'button';
  return node;
}

function metadata(name, label) {
  const row = element('div', '', 'comment-meta');
  const avatar = element('span', name[0].toUpperCase(), 'avatar');
  avatar.setAttribute('aria-hidden', 'true');
  row.append(avatar, element('strong', name), element('span', label));
  return row;
}

function addReplyDisplay(target, reply, label) {
  const row = element('div', '', 'comment');
  row.append(metadata(reply.name, label), element('p', reply.text));
  target.append(row);
  return row;
}

function likeCount(comment) {
  return comment.likes + Number(state.liked.includes(comment.id));
}

function orderedComments() {
  const comparators = {
    top: (a, b) => likeCount(b) - likeCount(a) || b.time - a.time,
    new: (a, b) => b.time - a.time,
    old: (a, b) => a.time - b.time
  };
  return [...comments].sort(comparators[sort.value]);
}

function updateOrder() {
  orderedComments().forEach((comment, index) => {
    const node = document.getElementById('reader-' + comment.id);
    if (list.children[index] !== node) list.insertBefore(node, list.children[index]);
  });
}

function buildThread(comment) {
  const thread = element('article', '', 'comment');
  thread.id = 'reader-' + comment.id;
  const actions = element('div', '', 'comment-actions');
  const like = button('');
  function updateLike() {
    like.textContent = 'Like · ' + likeCount(comment);
    like.setAttribute('aria-pressed', String(state.liked.includes(comment.id)));
    like.setAttribute('aria-label', 'Like comment by ' + comment.name + ', ' + likeCount(comment) + ' likes');
  }
  updateLike();
  like.addEventListener('click', () => {
    const liked = state.liked.includes(comment.id);
    state.liked = liked ? state.liked.filter(id => id !== comment.id) : [...state.liked, comment.id];
    updateLike();
    save();
    updateOrder();
    like.focus({ preventScroll: true });
  });

  const reply = button('Reply');
  const form = element('form', '', 'reply-form');
  form.id = 'reply-' + comment.id;
  form.hidden = true;
  reply.setAttribute('aria-expanded', 'false');
  reply.setAttribute('aria-controls', form.id);
  reply.setAttribute('aria-label', 'Reply to ' + comment.name);
  const input = element('textarea');
  input.id = 'message-' + comment.id;
  input.rows = 3;
  input.required = true;
  input.maxLength = 600;
  const label = element('label', 'Reply to ' + comment.name + ' (only visible to you)');
  label.htmlFor = input.id;
  const submit = button('Add reply');
  submit.type = 'submit';
  const cancel = button('Cancel');
  const replyActions = element('div', '', 'comment-actions');
  replyActions.append(submit, cancel);
  form.append(label, input, replyActions);
  const replies = element('div', '', 'replies');
  for (const item of exampleReplies[comment.id] || []) addReplyDisplay(replies, item, 'Fictional reply');
  for (const text of state.replies[comment.id] || []) addReplyDisplay(replies, { name: 'You', text }, 'Private reply');
  replies.hidden = !replies.children.length;

  function toggleReply(open) {
    form.hidden = !open;
    reply.setAttribute('aria-expanded', String(open));
    (open ? input : reply).focus();
  }
  reply.addEventListener('click', () => toggleReply(form.hidden));
  cancel.addEventListener('click', () => {
    form.reset();
    input.setCustomValidity('');
    toggleReply(false);
  });
  input.addEventListener('input', () => input.setCustomValidity(''));
  form.addEventListener('submit', event => {
    event.preventDefault();
    const text = input.value.trim();
    if (!text) {
      input.setCustomValidity('Enter a reply.');
      input.reportValidity();
      return;
    }
    (state.replies[comment.id] ||= []).push(text);
    const saved = save();
    addReplyDisplay(replies, { name: 'You', text }, 'Private reply');
    replies.hidden = false;
    form.reset();
    toggleReply(false);
    status.textContent = saved ? 'Reply added in this browser.' : 'Reply added for this visit.';
  });
  actions.append(like, reply);
  thread.append(metadata(comment.name, 'Fictional reader'), element('p', comment.text), actions, form, replies);
  return thread;
}

sort.value = ['top', 'new', 'old'].includes(state.sort) ? state.sort : 'top';
list.append(...orderedComments().map(buildThread));
document.querySelector('#comment-count').textContent = comments.length + ' fictional reader comments';
sort.addEventListener('change', () => {
  state.sort = sort.value;
  save();
  updateOrder();
});
discussion.hidden = false;
