
// tela teste de admin sobre os pedidos


import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  Alert,
} from 'react-native';

import { listarPedidosAdmin, atualizarStatusPedido, } from '../services/adminService';

const STATUS_ENTREGA = [
  { valor: 'recebido', texto: 'Recebido' },
  { valor: 'em_preparo', texto: 'Em preparo' },
  { valor: 'saiu_entrega', texto: 'Saiu para entrega' },
  { valor: 'entregue', texto: 'Entregue' },
  { valor: 'cancelado', texto: 'Cancelado' },
];

const STATUS_RETIRADA = [
  { valor: 'recebido', texto: 'Recebido' },
  { valor: 'em_preparo', texto: 'Em preparo' },
  { valor: 'pronto', texto: 'Pronto p/ retirada' },
  { valor: 'entregue', texto: 'Entregue' },
  { valor: 'cancelado', texto: 'Cancelado' },
];


export default function PedidosAdminScreen({ navigation }) {
  const [pedidos, setPedidos] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(null);
  const [pedidoAtualizando, setPedidoAtualizando] = useState(null);

  async function alterarStatus(pedidoId, novoStatus) {
  try {
    setPedidoAtualizando(pedidoId);

    const pedidoAtualizado = await atualizarStatusPedido({
      pedidoId,
      novoStatus,
    });

    setPedidos((pedidosAtuais) =>
      pedidosAtuais.map((pedido) =>
        pedido.id === pedidoId
          ? { ...pedido, status: pedidoAtualizado.status }
          : pedido
      )
    );

    Alert.alert('Sucesso', 'Status do pedido atualizado.');
  } catch (error) {
    Alert.alert('Erro', error.message);
  } finally {
    setPedidoAtualizando(null);
  }
}

  useEffect(() => {
    async function carregarPedidos() {
      try {
        const dados = await listarPedidosAdmin();
        setPedidos(dados);
      } catch (error) {
        setErro(error.message);
      } finally {
        setCarregando(false);
      }
    }

    carregarPedidos();
  }, []);

  if (carregando) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" />
        <Text>Carregando pedidos...</Text>
      </View>
    );
  }

  if (erro) {
    return (
      <View style={styles.container}>
        <Text style={styles.erro}>{erro}</Text>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.titulo}>
        Pedidos ({pedidos.length})
      </Text>

      {pedidos.length === 0 ? (
        <Text>Nenhum pedido cadastrado.</Text>
      ) : (
        pedidos.map((pedido) => {

  return (
          <View key={pedido.id} style={styles.item}>
            <Text style={styles.nome}>
              Pedido #{pedido.numero}
            </Text>

            <Text>
              Cliente: {pedido.clientes?.nome || 'Não identificado'}
            </Text>

            <Text>
              Telefone: {pedido.clientes?.telefone || 'Não informado'}
            </Text>

            <Text>
               Status: {
                pedido.status === 'pronto' && pedido.tipo === 'retirada'
                  ? 'Pronto p/ retirada'
                    : pedido.status === 'em_preparo'
                      ? 'Em preparo'
                        : pedido.status === 'saiu_entrega'
                          ? 'Saiu para entrega'
                          : pedido.status.charAt(0).toUpperCase() + pedido.status.slice(1)
                        }
            </Text>

            <Text>Tipo: {pedido.tipo}</Text>
            <Text>Pagamento: {pedido.pagamento}</Text>

                        {pedido.tipo === 'entrega' && (
              <Text>
                  Endereço de entrega: {pedido.endereco_entrega || 'Não informado'}
              </Text>
              )}
                        
            <Text>
              Total: R$ {Number(pedido.total).toFixed(2)}
            </Text>

            {/* Abre os itens e os detalhes deste pedido (Adrian Rafa) */}
            <TouchableOpacity
              style={styles.botaoDetalhes}
              onPress={() =>
                navigation.navigate('DetalhesPedidoAdmin', { pedido })
              }
              accessibilityRole="button"
              accessibilityLabel={`Ver detalhes do pedido ${pedido.numero}`}
            >
              <Text style={styles.textoBotaoDetalhes}>Ver detalhes</Text>
            </TouchableOpacity>

          <View style={styles.listaStatus}>
  {(pedido.tipo === 'retirada'
    ? STATUS_RETIRADA
    : STATUS_ENTREGA
  ).map((status) => (
    <TouchableOpacity
      key={status.valor}
      style={[
        styles.opcaoStatus,
        pedido.status === status.valor && styles.statusSelecionado,
      ]}
      disabled={
        pedidoAtualizando !== null ||
        pedido.status === status.valor
      }
      onPress={() => alterarStatus(pedido.id, status.valor)}
    >
      <Text
        style={[
          styles.textoStatus,
          pedido.status === status.valor && styles.textoStatusSelecionado,
        ]}
      >
        {status.texto}
      </Text>
          </TouchableOpacity>
        ))}
        </View>
          </View>
          );
        })
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    padding: 20,
  },

  titulo: {
    fontSize: 25,
    fontWeight: 'bold',
    marginBottom: 20,
  },

  item: {
    padding: 15,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
  },

  nome: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 8,
  },

  listaStatus: {
  flexDirection: 'row',
  flexWrap: 'wrap',
  gap: 10,
  marginTop: 15,
},

opcaoStatus: {
  backgroundColor: '#E5E7EB',
  borderWidth: 1,
  borderColor: '#9CA3AF',
  paddingVertical: 10,
  paddingHorizontal: 14,
  borderRadius: 8,
  alignItems: 'center',
  justifyContent: 'center',
},

statusSelecionado: {
  backgroundColor: '#2563EB',
  borderColor: '#2563EB',
},

textoStatus: {
  color: '#374151',
  fontSize: 14,
  fontWeight: '600',
},

textoStatusSelecionado: {
  color: '#FFFFFF',
  fontWeight: 'bold',
},

  botaoDetalhes: {
    alignSelf: 'flex-start',
    marginTop: 12,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: '#D62828',
    borderRadius: 8,
  },

  textoBotaoDetalhes: {
    color: '#D62828',
    fontSize: 14,
    fontWeight: '700',
  },

  erro: {
    color: 'red',
  },
});
