export class LiveCursors {
  static componentName = 'LiveCursors'
  static defaultState = {
    cursors: {},
    myId: '',
    myColor: '',
    myName: '',
  }
  static publicActions = ['move']
}