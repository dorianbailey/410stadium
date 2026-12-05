// Command bus between the DOM tour UI and the in-canvas controllers.
export const tourBus = {
  goTo: (_id: string) => {},
  aerial: () => {},
  resetStop: () => {},
  lookAt: (_p: [number, number, number]) => {},
  enterWalk: () => {},
  skip: () => {},
  ready: false,
};
