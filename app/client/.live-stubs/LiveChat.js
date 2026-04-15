export class LiveChat {
  static componentName = 'LiveChat'
  static defaultState = {
    messages: []
  }
  static publicActions = ['sendMessage']
}