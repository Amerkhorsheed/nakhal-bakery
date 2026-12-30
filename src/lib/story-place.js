// موضع مستقل لكل زيارة، حتى لو عاد الزائر عدة صفحات إلى الوراء.
export const storyPlace = {
  load: () => history.state?.story,
  save: (story) => history.replaceState({ ...history.state, story }, ''),
};
