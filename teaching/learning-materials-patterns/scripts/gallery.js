const family = document.querySelector('#family');
const useCase = document.querySelector('#use-case');
const statusKind = document.querySelector('#status-kind');
const appearance = document.querySelector('#appearance');
const count = document.querySelector('#count');
const groups = [...document.querySelectorAll('.family')].map(section => ({
  section,
  cards: [...section.querySelectorAll('.card')].map(card => ({
    card,
    cases: card.dataset.cases.split('|'),
  })),
}));

function filter() {
  let visible = 0;
  for (const { section, cards } of groups) {
    const matchesFamily = !family.value || section.dataset.family === family.value;
    let groupCount = 0;
    for (const { card, cases } of cards) {
      const matchesUseCase = !useCase.value || cases.includes(useCase.value);
      const matchesStatus = !statusKind.value || card.dataset.statusKind === statusKind.value;
      card.hidden = !(matchesFamily && matchesUseCase && matchesStatus);
      if (!card.hidden) groupCount += 1;
    }
    section.hidden = groupCount === 0;
    visible += groupCount;
  }
  count.textContent = visible === 1
    ? count.dataset.one
    : count.dataset.many.replace('{count}', visible);
  document.querySelector('#empty').hidden = visible !== 0;
}

function applyAppearance() {
  document.documentElement.dataset.theme = appearance.value;
}

function showLinkedCard() {
  const card = document.getElementById(location.hash.slice(1));
  if (card?.matches('.card') && card.hidden) {
    family.value = '';
    useCase.value = '';
    statusKind.value = '';
    filter();
    card.scrollIntoView();
  }
}

family.addEventListener('change', filter);
useCase.addEventListener('change', filter);
statusKind.addEventListener('change', filter);
appearance.addEventListener('change', applyAppearance);
window.addEventListener('hashchange', showLinkedCard);
filter();
applyAppearance();
showLinkedCard();
document.querySelector('.filters').hidden = false;
