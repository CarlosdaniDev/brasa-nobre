import { EnderecoCep } from '../services/cep.service';

/** Deixa só os números do CEP, no máximo 8. */
export function limparCep(valor: string): string {
  return valor.replace(/\D/g, '').slice(0, 8);
}

/** Máscara enquanto a pessoa digita: "35680000" vira "35680-000". */
export function formatarCep(valor: string): string {
  const numeros = limparCep(valor);
  return numeros.length > 5 ? `${numeros.slice(0, 5)}-${numeros.slice(5)}` : numeros;
}

/**
 * Monta o texto do campo Endereço a partir do CEP.
 * CEP de cidade pequena (ex: Itaguara) não tem rua: aí fica só bairro e cidade.
 */
export function textoEndereco({ rua, bairro, cidade, uf }: EnderecoCep): string {
  const local = cidade && uf ? `${cidade}/${uf}` : cidade;
  return [rua, bairro, local].filter(Boolean).join(', ');
}
