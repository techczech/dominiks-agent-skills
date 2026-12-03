
function projectRole() {
  const author = one('#work-role').value === 'author';
  statusText('#work-description',author ?
    'The series author owns lesson readiness and submits one day folder that follows contract v1.' :
    'The platform owner maintains contract v1, the date gate and the shared release checks.');
  one('#submit-lesson').hidden = !author;
  statusText('#work-status','');
}
listen('#work-role','change',projectRole);
listen('#submit-lesson','click',() => statusText('#work-status',
  'Ready day accepted in the exercise. The title, date, readiness and article match contract v1.'));
all('[data-direction]').forEach(button => button.addEventListener('click',() => {
  all('[data-direction]').forEach(choice => choice.setAttribute('aria-pressed',choice===button));
  const checks = {'Read first':'Check that the explanation makes sense before the video.',
    'Listen and read':'Check the side-by-side layout at wide widths and the player-first order on phones.',
    'One idea per card':'Check that each card can stand alone and that Next follows the script order.'};
  statusText('#direction-review',checks[button.dataset.direction]);
}));
projectRole();
