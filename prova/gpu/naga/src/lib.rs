use naga::{front::glsl, back::wgsl, valid::{Capabilities, ValidationFlags, Validator}, ShaderStage};
pub fn traduci(s: &str, stage: u32) -> Result<String, String> {
    let st = if stage == 0 { ShaderStage::Vertex } else { ShaderStage::Fragment };
    let m = glsl::Frontend::default().parse(&glsl::Options::from(st), s).map_err(|e| format!("lettura: {}", e.emit_to_string(s)))?;
    let i = Validator::new(ValidationFlags::all(), Capabilities::all()).validate(&m).map_err(|e| format!("controllo: {}", e.emit_to_string(s)))?;
    wgsl::write_string(&m, &i, wgsl::WriterFlags::empty()).map_err(|e| format!("scrittura: {e}"))
}
#[no_mangle] pub extern "C" fn prendi(n: usize) -> *mut u8 { let mut v = Vec::<u8>::with_capacity(n); let p = v.as_mut_ptr(); std::mem::forget(v); p }
#[no_mangle] pub unsafe extern "C" fn lascia(p: *mut u8, n: usize) { drop(Vec::from_raw_parts(p, 0, n)); }
static mut FUORI: Vec<u8> = Vec::new();
#[no_mangle] pub unsafe extern "C" fn traduci_c(p: *const u8, n: usize, stage: u32) -> u32 {
    let s = std::str::from_utf8_unchecked(std::slice::from_raw_parts(p, n));
    let (ok, t) = match traduci(s, stage) { Ok(t) => (1, t), Err(t) => (0, t) }; *(&raw mut FUORI) = t.into_bytes(); ok
}
#[no_mangle] pub unsafe extern "C" fn dove() -> *const u8 { (*(&raw const FUORI)).as_ptr() }
#[no_mangle] pub unsafe extern "C" fn quanto() -> usize { (*(&raw const FUORI)).len() }
