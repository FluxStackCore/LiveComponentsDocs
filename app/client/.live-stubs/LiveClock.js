export class LiveClock {
  static componentName = 'LiveClock'
  static defaultState = {
    time: '',
    date: '',
    timestamp: 0,
    timezone: 'America/Sao_Paulo',
    ticking: true,
  }
  static publicActions = ['toggleTicking', 'setTimezone']
}