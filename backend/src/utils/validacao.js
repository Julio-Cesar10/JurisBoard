import { invalido } from "./erros.js";

export function texto(v, campo, { min = 0, max = 2000, obrigatorio = false } = {}) {
  const t = String(v ?? "").trim();
  if ((obrigatorio || min > 0) && t.length === 0) throw invalido(`Informe ${campo}.`);
  if (t.length < min) throw invalido(`${campo[0].toUpperCase() + campo.slice(1)}: mínimo de ${min} caracteres.`);
  if (t.length > max) throw invalido(`${campo[0].toUpperCase() + campo.slice(1)}: máximo de ${max} caracteres.`);
  return t;
}
export function dataISO(v, campo = "data") {
  if (v === undefined || v === null || v === "") return null;
  const s = String(v);
  const d = new Date(`${s}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s) || Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== s)
    throw invalido(`Data inválida em ${campo}.`);
  return s;
}
export function enumerado(v, lista, campo) {
  if (!lista.includes(v)) throw invalido(`Valor inválido em ${campo}.`);
  return v;
}
export function inteiro(v, campo = "identificador") {
  const n = Number(v);
  if (!Number.isInteger(n) || n <= 0) throw invalido(`Valor inválido em ${campo}.`);
  return n;
}
export function senha(v) {
  const s = String(v ?? "");
  if (s.length < 6) throw invalido("A senha precisa ter ao menos 6 caracteres.");
  if (Buffer.byteLength(s) > 72) throw invalido("A senha pode ter no máximo 72 caracteres.");
  return s;
}
export function login(v) {
  const s = String(v ?? "").trim();
  if (!/^[a-zA-Z0-9._-]{3,40}$/.test(s))
    throw invalido("Usuário: de 3 a 40 caracteres, só letras, números, ponto, hífen ou sublinhado.");
  return s;
}
export function cor(v) {
  return /^#[0-9a-fA-F]{6}$/.test(String(v ?? "")) ? String(v).toLowerCase() : "#5b9a3a";
}
export function link(v) {
  const s = String(v ?? "").trim();
  if (s && !/^https:\/\/\S+$/.test(s)) throw invalido("O link deve começar com https://");
  if (s.length > 1000) throw invalido("Link muito longo.");
  return s;
}
