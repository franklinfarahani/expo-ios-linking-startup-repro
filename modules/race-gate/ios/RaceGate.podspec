Pod::Spec.new do |s|
  s.name = 'RaceGate'
  s.version = '1.0.0'
  s.summary = 'Deterministic deep-link reproduction gate'
  s.description = s.summary
  s.license = 'MIT'
  s.author = 'Repro'
  s.homepage = 'https://docs.expo.dev/modules/'
  s.source = { git: '' }
  s.platforms = { :ios => '16.4' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES', 'SWIFT_COMPILATION_MODE' => 'wholemodule' }
  s.source_files = '**/*.swift'
end
