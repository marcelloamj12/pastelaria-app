// =====================================================================
// src/screens/DetalhesPedidoAdminScreen.js
// Detalhes de um pedido, aberto a partir de "Gerenciar pedidos".
//
// Cartão: Detalhes do pedido no painel do admin
// Responsável: Adrian Rafa
//
// Esta tela reaproveita a antiga "Consultar itens dos pedidos"
// (ItensPedidosAdminScreen, do Nicolas), que mostrava os itens de todos
// os pedidos agrupados. Agora ela mostra um pedido só: os dados do
// pedido, os itens com a observação de cada um e os totais.
//
// Os dados do pedido chegam pela navegação (route.params.pedido), vindos
// da lista de pedidos. Os itens são buscados no banco pelo id do pedido,
// com o buscarItensDoPedidoAdmin() do adminService.
// =====================================================================

import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { buscarItensDoPedidoAdmin } from '../services/adminService';
import { cores, bordas } from '../theme/theme';

const TEXTO_STATUS = {
  recebido: 'Recebido',
  em_preparo: 'Em preparo',
  pronto: 'Pronto p/ retirada',
  saiu_entrega: 'Saiu para entrega',
  entregue: 'Entregue',
  cancelado: 'Cancelado',
};

const TEXTO_PAGAMENTO = {
  pix: 'Pix',
  dinheiro: 'Dinheiro',
  cartao: 'Cartão',
  credito: 'Cartão de crédito',
  debito: 'Cartão de débito',
  cartao_credito: 'Cartão de crédito',
  cartao_debito: 'Cartão de débito',
};

function formatarDinheiro(valor) {
  const numero = Number(valor) || 0;
  const [inteiro, centavos] = numero.toFixed(2).split('.');
  return `R$ ${inteiro.replace(/\B(?=(\d{3})+(?!\d))/g, '.')},${centavos}`;
}

function formatarTelefone(telefone = '') {
  const n = String(telefone).replace(/\D/g, '');
  if (n.length === 11) return `(${n.slice(0, 2)}) ${n.slice(2, 7)}-${n.slice(7)}`;
  if (n.length === 10) return `(${n.slice(0, 2)}) ${n.slice(2, 6)}-${n.slice(6)}`;
  return telefone || 'Não informado';
}

function formatarDataHora(dataIso) {
  if (!dataIso) return '';
  const d = new Date(dataIso);
  if (Number.isNaN(d.getTime())) return '';
  const dois = (x) => String(x).padStart(2, '0');
  return `${dois(d.getDate())}/${dois(d.getMonth() + 1)}/${d.getFullYear()} às ${dois(d.getHours())}:${dois(d.getMinutes())}`;
}

// "saiu_entrega" vira "Saiu entrega": para valores que não estão nas listas
function primeiraMaiuscula(texto = '') {
  const limpo = String(texto || '').replace(/_/g, ' ');
  return limpo ? limpo.charAt(0).toUpperCase() + limpo.slice(1) : '';
}

function Linha({ rotulo, valor }) {
  return (
    <View style={styles.linha}>
      <Text style={styles.rotulo}>{rotulo}</Text>
      <Text style={styles.valor}>{valor}</Text>
    </View>
  );
}

export default function DetalhesPedidoAdminScreen({ route }) {
  const pedido = route?.params?.pedido;

  const [itens, setItens] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');

  const carregarItens = useCallback(async () => {
    if (!pedido?.id) return;
    setErro('');
    setCarregando(true);
    try {
      setItens(await buscarItensDoPedidoAdmin(pedido.id));
    } catch (e) {
      setErro('Não foi possível carregar os itens deste pedido. Tente de novo.');
    } finally {
      setCarregando(false);
    }
  }, [pedido?.id]);

  useEffect(() => {
    carregarItens();
  }, [carregarItens]);

  // Abriu a tela sem um pedido (por exemplo, recarregando a página)
  if (!pedido) {
    return (
      <View style={styles.centro}>
        <Text style={styles.textoCentro}>
          Pedido não encontrado. Volte para a lista de pedidos e abra de novo.
        </Text>
      </View>
    );
  }

  const ehEntrega = pedido.tipo === 'entrega';
  const cancelado = pedido.status === 'cancelado';

  return (
    <ScrollView style={styles.tela} contentContainerStyle={styles.conteudo}>
      {/* Cabeçalho do pedido */}
      <View style={styles.cartao}>
        <View style={styles.topo}>
          <Text style={styles.numero}>Pedido #{pedido.numero}</Text>
          <View style={[styles.etiqueta, cancelado && styles.etiquetaCancelada]}>
            <Text style={[styles.textoEtiqueta, cancelado && styles.textoEtiquetaCancelada]}>
              {TEXTO_STATUS[pedido.status] || primeiraMaiuscula(pedido.status)}
            </Text>
          </View>
        </View>
        {pedido.criado_em ? (
          <Text style={styles.data}>Feito em {formatarDataHora(pedido.criado_em)}</Text>
        ) : null}
      </View>

      {/* Cliente e entrega */}
      <View style={styles.cartao}>
        <Text style={styles.secao}>Cliente</Text>
        <Linha rotulo="Nome" valor={pedido.clientes?.nome || 'Não identificado'} />
        <Linha rotulo="Telefone" valor={formatarTelefone(pedido.clientes?.telefone)} />
        <Linha rotulo="Tipo" valor={ehEntrega ? 'Entrega' : 'Retirada'} />
        <Linha
          rotulo="Pagamento"
          valor={TEXTO_PAGAMENTO[pedido.pagamento] || primeiraMaiuscula(pedido.pagamento) || '-'}
        />
        {ehEntrega ? (
          <Linha rotulo="Endereço" valor={pedido.endereco_entrega || 'Não informado'} />
        ) : null}
        {pedido.observacoes ? (
          <Linha rotulo="Observação do pedido" valor={pedido.observacoes} />
        ) : null}
      </View>

      {/* Itens */}
      <View style={styles.cartao}>
        <Text style={styles.secao}>Itens</Text>

        {carregando ? (
          <View style={styles.carregandoItens}>
            <ActivityIndicator color={cores.primaria} />
            <Text style={styles.textoCentro}>Carregando itens...</Text>
          </View>
        ) : erro ? (
          <View>
            <View style={styles.caixaErro}>
              <Text style={styles.textoErro}>{erro}</Text>
            </View>
            <Pressable
              onPress={carregarItens}
              style={({ pressed }) => [styles.botao, pressed && styles.botaoPressionado]}
              accessibilityRole="button"
            >
              <Text style={styles.textoBotao}>Tentar de novo</Text>
            </Pressable>
          </View>
        ) : itens.length === 0 ? (
          <Text style={styles.textoCentro}>Nenhum item neste pedido.</Text>
        ) : (
          itens.map((item, indice) => (
            <View key={item.id} style={[styles.item, indice > 0 && styles.itemComBorda]}>
              <View style={styles.itemTopo}>
                <Text style={styles.itemNome}>
                  {item.quantidade}x {item.nome_produto}
                </Text>
                <Text style={styles.itemSubtotal}>{formatarDinheiro(item.subtotal)}</Text>
              </View>
              <Text style={styles.itemPreco}>
                {formatarDinheiro(item.preco_unitario)} cada
              </Text>
              {item.observacao ? (
                <Text style={styles.itemObservacao}>Obs.: {item.observacao}</Text>
              ) : null}
            </View>
          ))
        )}
      </View>

      {/* Totais */}
      <View style={styles.cartao}>
        <Linha rotulo="Subtotal" valor={formatarDinheiro(pedido.subtotal)} />
        <Linha rotulo="Taxa de entrega" valor={formatarDinheiro(pedido.taxa_entrega)} />
        <View style={styles.linhaTotal}>
          <Text style={styles.total}>Total</Text>
          <Text style={styles.total}>{formatarDinheiro(pedido.total)}</Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  tela: {
    flex: 1,
    backgroundColor: cores.fundo,
  },
  conteudo: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    padding: 16,
    paddingBottom: 32,
  },
  centro: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: cores.fundo,
  },
  textoCentro: {
    marginTop: 8,
    fontSize: 14,
    textAlign: 'center',
    color: cores.textoSecundario,
  },
  cartao: {
    marginBottom: 12,
    padding: 16,
    backgroundColor: cores.branco,
    borderWidth: 1,
    borderColor: cores.borda,
    borderRadius: bordas.grande,
  },
  topo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  numero: {
    fontSize: 22,
    fontWeight: '800',
    color: cores.texto,
  },
  data: {
    marginTop: 4,
    fontSize: 13,
    color: cores.textoSecundario,
  },
  etiqueta: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: '#FFF6DB',
    borderRadius: bordas.pequena,
  },
  etiquetaCancelada: {
    backgroundColor: '#FDECEC',
  },
  textoEtiqueta: {
    fontSize: 13,
    fontWeight: '700',
    color: cores.texto,
  },
  textoEtiquetaCancelada: {
    color: cores.erro,
  },
  secao: {
    marginBottom: 8,
    fontSize: 16,
    fontWeight: '700',
    color: cores.texto,
  },
  linha: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  rotulo: {
    marginRight: 12,
    fontSize: 14,
    color: cores.textoSecundario,
  },
  valor: {
    flexShrink: 1,
    fontSize: 14,
    textAlign: 'right',
    color: cores.texto,
  },
  carregandoItens: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  item: {
    paddingVertical: 10,
  },
  itemComBorda: {
    borderTopWidth: 1,
    borderTopColor: cores.borda,
  },
  itemTopo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  itemNome: {
    flex: 1,
    marginRight: 12,
    fontSize: 15,
    fontWeight: '700',
    color: cores.texto,
  },
  itemSubtotal: {
    fontSize: 15,
    fontWeight: '700',
    color: cores.texto,
  },
  itemPreco: {
    marginTop: 2,
    fontSize: 13,
    color: cores.textoSecundario,
  },
  itemObservacao: {
    marginTop: 4,
    fontSize: 13,
    fontStyle: 'italic',
    color: cores.primaria,
  },
  linhaTotal: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: cores.borda,
  },
  total: {
    fontSize: 18,
    fontWeight: '800',
    color: cores.texto,
  },
  caixaErro: {
    marginBottom: 12,
    padding: 12,
    backgroundColor: '#FDECEC',
    borderLeftWidth: 4,
    borderLeftColor: cores.erro,
    borderRadius: bordas.pequena,
  },
  textoErro: {
    fontSize: 14,
    color: cores.erro,
  },
  botao: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: cores.primaria,
    borderRadius: bordas.media,
  },
  botaoPressionado: {
    backgroundColor: cores.primariaEscura,
  },
  textoBotao: {
    fontSize: 15,
    fontWeight: '700',
    color: cores.branco,
  },
});
