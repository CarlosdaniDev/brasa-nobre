import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

/** Resposta da API pública ViaCEP (só os campos que usamos). */
interface RespostaViaCep {
  logradouro?: string;
  bairro?: string;
  localidade?: string;
  uf?: string;
  /** O ViaCEP responde { erro: true } (ou "true") quando o CEP não existe. */
  erro?: boolean | string;
}

export interface EnderecoCep {
  rua: string;
  bairro: string;
  cidade: string;
  uf: string;
}

@Injectable({ providedIn: 'root' })
export class CepService {
  private readonly http = inject(HttpClient);

  /** Busca o endereço de um CEP (só números). Devolve null quando o CEP não existe. */
  buscar(cep: string): Observable<EnderecoCep | null> {
    return this.http.get<RespostaViaCep>(`https://viacep.com.br/ws/${cep}/json/`).pipe(
      map((resposta) =>
        resposta.erro
          ? null
          : {
              rua: resposta.logradouro ?? '',
              bairro: resposta.bairro ?? '',
              cidade: resposta.localidade ?? '',
              uf: resposta.uf ?? '',
            },
      ),
    );
  }
}
