interface RoadlyInitOptions {
  container: string | HTMLElement
  widgetKey: string
  getToken: () => Promise<string>
}

interface Window {
  Roadly: {
    init: (options: RoadlyInitOptions) => void
    shutdown: () => void
  }
}
