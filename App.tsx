import { StatusBar } from 'expo-status-bar';
import {
  StyleSheet,
  TextInput,
  Text,
  View,
  FlatList,
  TouchableOpacity,
  Alert,
} from 'react-native';
import * as SQLite from 'expo-sqlite';
import { useEffect, useState } from 'react';

type Habito = {
  id: number;
  nome: string;
  frequencia: string;
  concluido: number;
};

export default function App() {
  const [nome, setNome] = useState('');
  const [frequencia, setFrequencia] = useState('');
  const [habitos, setHabitos] = useState<Habito[]>([]);
  const [db, setDb] = useState<SQLite.SQLiteDatabase | null>(null);
  const [concluidos, setConcluidos] = useState(0);
  const [mostrarFormulario, setMostrarFormulario] = useState(false);

  useEffect(() => {
    const iniciarBanco = async () => {
      try {
        const database = await SQLite.openDatabaseAsync('habitos.db');

        await database.execAsync(`
          CREATE TABLE IF NOT EXISTS habitos (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            nome TEXT NOT NULL,
            frequencia TEXT NOT NULL,
            concluido INTEGER DEFAULT 0
          );
        `);

        setDb(database);
      } catch (error) {
        console.error(error);
      }
    };

    iniciarBanco();
  }, []);

  useEffect(() => {
    if (db) {
      carregarHabitos();
    }
  }, [db]);

  const carregarHabitos = async () => {
    if (!db) return;

    try {
      const resultado = await db.getAllAsync<Habito>(
        'SELECT * FROM habitos ORDER BY id DESC;'
      );

      setHabitos(resultado);

      const resultadoConcluidos = await db.getFirstAsync<{ total: number }>(
        'SELECT COUNT(*) AS total FROM habitos WHERE concluido = 1;'
      );

      setConcluidos(resultadoConcluidos?.total ?? 0);
    } catch (error) {
      console.error(error);
    }
  };

  const adicionarHabito = async () => {
    if (!db) return;

    if (nome.trim() === '' || frequencia.trim() === '') {
      Alert.alert('Atenção', 'Preencha todos os campos.');
      return;
    }

    try {
      await db.runAsync(
        `INSERT INTO habitos (nome, frequencia, concluido)
         VALUES (?, ?, 0);`,
        [nome.trim(), frequencia.trim()]
      );

      setNome('');
      setFrequencia('');
      setMostrarFormulario(false);

      await carregarHabitos();
    } catch (error) {
      console.error(error);
    }
  };

  const alternarConclusao = async (
    id: number,
    concluidoAtual: number
  ) => {
    if (!db) return;

    try {
      const novoStatus = concluidoAtual === 1 ? 0 : 1;

      await db.runAsync(
        'UPDATE habitos SET concluido = ? WHERE id = ?;',
        [novoStatus, id]
      );

      await carregarHabitos();
    } catch (error) {
      console.error(error);
    }
  };

  const excluirHabito = async (id: number) => {
    if (!db) return;

    Alert.alert(
      'Excluir hábito',
      'Deseja realmente excluir este hábito?',
      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },
        {
          text: 'Excluir',
          onPress: async () => {
            await db.runAsync(
              'DELETE FROM habitos WHERE id = ?;',
              [id]
            );

            await carregarHabitos();
          },
        },
      ]
    );
  };

  const renderHabito = ({ item }: { item: Habito }) => {
    return (
      <View style={styles.habito}>
        <TouchableOpacity
          style={styles.checkbox}
          onPress={() =>
            alternarConclusao(item.id, item.concluido)
          }
        >
          <Text style={styles.checkboxTexto}>
            {item.concluido === 1 ? '✓' : ''}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.info}
          onPress={() =>
            alternarConclusao(item.id, item.concluido)
          }
        >
          <Text
            style={[
              styles.nomeHabito,
              item.concluido === 1 && styles.concluido,
            ]}
          >
            {item.nome}
          </Text>

          <Text style={styles.frequencia}>
            {item.frequencia}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => excluirHabito(item.id)}
        >
          <Text style={styles.remover}>Remover</Text>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />

      <Text style={styles.titulo}>
        CONTROLE DE HÁBITOS
      </Text>

      <TouchableOpacity
        style={styles.adicionar}
        onPress={() =>
          setMostrarFormulario(!mostrarFormulario)
        }
      >
        <Text style={styles.adicionarTexto}>
          + ADICIONAR NOVO
        </Text>
      </TouchableOpacity>

      {mostrarFormulario && (
        <View style={styles.formulario}>
          <Text style={styles.label}>
            Nome do Hábito:
          </Text>

          <TextInput
            value={nome}
            onChangeText={setNome}
            placeholder="Digite o hábito"
            style={styles.input}
          />

          <Text style={styles.label}>
            Frequência:
          </Text>

          <TextInput
            value={frequencia}
            onChangeText={setFrequencia}
            placeholder="Ex: Diário"
            style={styles.input}
          />

          <TouchableOpacity
            style={styles.salvar}
            onPress={adicionarHabito}
          >
            <Text style={styles.salvarTexto}>
              SALVAR HÁBITO
            </Text>
          </TouchableOpacity>
        </View>
      )}

      <View style={styles.tituloLista}>
        <Text style={styles.listaTexto}>
          MEUS HÁBITOS DIÁRIOS
        </Text>

        <Text style={styles.contador}>
          {concluidos}/{habitos.length}
        </Text>
      </View>

      <FlatList
        data={habitos}
        keyExtractor={(item) => item.id.toString()}
        renderItem={renderHabito}
        ListEmptyComponent={
          <Text style={styles.vazio}>
            Nenhum hábito cadastrado.
          </Text>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    padding: 20,
    paddingTop: 50,
  },

  titulo: {
    fontSize: 25,
    fontWeight: 'bold',
    marginBottom: 20,
  },

  adicionar: {
    marginBottom: 15,
  },

  adicionarTexto: {
    fontSize: 18,
    color: '#444',
  },

  formulario: {
    borderWidth: 1,
    borderColor: '#777',
    borderRadius: 10,
    padding: 15,
    marginBottom: 20,
  },

  label: {
    fontSize: 16,
    marginBottom: 5,
  },

  input: {
    borderBottomWidth: 1,
    borderBottomColor: '#777',
    padding: 8,
    marginBottom: 15,
    fontSize: 16,
  },

  salvar: {
    borderWidth: 2,
    borderColor: '#333',
    borderRadius: 10,
    padding: 10,
    alignItems: 'center',
  },

  salvarTexto: {
    fontSize: 18,
    fontWeight: 'bold',
  },

  tituloLista: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },

  listaTexto: {
    fontSize: 18,
    fontWeight: 'bold',
  },

  contador: {
    fontSize: 15,
  },

  habito: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#888',
    borderRadius: 10,
    padding: 10,
    marginBottom: 10,
  },

  checkbox: {
    width: 28,
    height: 28,
    borderWidth: 1,
    borderColor: '#555',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },

  checkboxTexto: {
    fontSize: 20,
  },

  info: {
    flex: 1,
  },

  nomeHabito: {
    fontSize: 17,
    fontWeight: 'bold',
  },

  concluido: {
    textDecorationLine: 'line-through',
    color: '#777',
  },

  frequencia: {
    fontSize: 14,
    color: '#555',
    marginTop: 3,
  },

  remover: {
    fontSize: 14,
    color: '#555',
  },

  vazio: {
    textAlign: 'center',
    marginTop: 20,
    color: '#777',
  },
});