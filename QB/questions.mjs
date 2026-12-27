import {canonicalTopic, topicLabel} from './taxonomy.mjs';

async function loadJSON(path) {
  const response = await fetch(new URL(path, document.baseURI));
  if (!response.ok) throw new Error('Question index is unavailable.');
  return response.json();
}

export async function loadBiology() {
  const [bank, oxford] = await Promise.all([loadJSON('bank/index.json'), loadJSON('bank/oxford/catalog.json')]);
  const quiz = await loadJSON(oxford.quizPath);
  bank.sources = [...oxford.sources, ...bank.sources.filter(s => s.publisher !== 'Oxford')];
  bank.questions = [...bank.questions.filter(q => q.publisher !== 'Oxford'), ...quiz.questions];
  for (const question of bank.questions) {
    question.sourceTopic = question.topic;
    question.topic = canonicalTopic(question.topic);
    question.topicZh = topicLabel(question.topic, 'zh');
  }
  for (const source of bank.sources) {
    if (source.publisher !== 'Oxford') source.topic = canonicalTopic(source.topic);
  }
  return bank;
}

export const loadEconomics = () => loadJSON('bank/economics/index.json');

export function libraryLink(search, open) {
  const params = new URLSearchParams({q:search});
  if (open) params.set('open', open);
  return `#library?${params}`;
}
