const _mark = performance.mark.bind(performance)

performance.mark = function (name: string, options?: PerformanceMarkOptions) {
  if (options?.startTime !== undefined && options.startTime < 0) {
    return _mark(name, { ...options, startTime: 0 })
  }
  return _mark(name, options)
}
