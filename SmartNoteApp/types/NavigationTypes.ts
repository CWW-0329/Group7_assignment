// Navigation type definitions. 
// They make sure each screen receives the correct route parameters.
// Example: NoteDetail and EditNote must receive a note id.

export type NoteStackParamList = {
  NotesHome: undefined;
  AddNote: undefined;
  NoteDetail: {id: number};
  EditNote: {id: number};
};

export type MainTabParamList = {
  Notes: undefined;
  Categories: undefined;
  CloudSync: undefined;
};

export type RootDrawerParamList = {
  Main: undefined;
  About: undefined;
};
