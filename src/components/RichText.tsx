import { createContext, memo, useCallback, useContext, useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View, type StyleProp, type TextStyle } from 'react-native';
import type { Block, Run } from '../types';
import { useColors } from '../theme';
import { Sheet, Button, Txt } from './ui';

const BOLD = 1;
const ITALIC = 2;

type ShowDefinition = (word: string, definition: string) => void;
const DefinitionContext = createContext<ShowDefinition>(() => {});

/** Muestra el significado de las palabras subrayadas. En la web salía al pasar el ratón. */
export function DefinitionProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [entry, setEntry] = useState({ word: '', definition: '' });
  const show = useCallback<ShowDefinition>((word, definition) => {
    setEntry({ word: word.trim(), definition });
    setOpen(true);
  }, []);
  return (
    <DefinitionContext.Provider value={show}>
      {children}
      <Sheet open={open} onClose={() => setOpen(false)}>
        <Txt size={20} weight="700">
          {entry.word}
        </Txt>
        <Txt size={17} style={{ marginTop: 6, lineHeight: 25 }}>
          {entry.definition}
        </Txt>
        <Button label="Cerrar" onPress={() => setOpen(false)} style={{ marginTop: 20 }} />
      </Sheet>
    </DefinitionContext.Provider>
  );
}

interface RichTextProps {
  runs: Run[];
  style?: StyleProp<TextStyle>;
  /**
   * Si el texto está dentro de un botón, tocar una palabra subrayada hace lo mismo que el botón
   * y la definición sale al mantenerla pulsada.
   */
  onPress?: () => void;
}

export const RichText = memo(function RichText({ runs, style, onPress }: RichTextProps) {
  const c = useColors();
  const showDefinition = useContext(DefinitionContext);
  return (
    <Text style={[{ color: c.label }, style]}>
      {runs.map((run, i) => {
        if (typeof run === 'string') return run;
        const [format, text, definition] = run;
        const define = definition ? () => showDefinition(text, definition) : undefined;
        return (
          <Text
            key={i}
            onPress={define && (onPress ?? define)}
            onLongPress={define}
            suppressHighlighting
            style={[
              Boolean(format & BOLD) && styles.bold,
              Boolean(format & ITALIC) && styles.italic,
              definition !== undefined && styles.defined,
            ]}
          >
            {text}
          </Text>
        );
      })}
    </Text>
  );
});

export const ManualBlocks = memo(function ManualBlocks({ blocks }: { blocks: Block[] }) {
  const c = useColors();
  return (
    <View style={{ gap: 10 }}>
      {blocks.map((block, i) => {
        if ('p' in block) return <RichText key={i} runs={block.p} style={styles.body} />;
        if ('li' in block) {
          return (
            <View key={i} style={[styles.item, { paddingLeft: block.n * 16 }]}>
              <Text style={[styles.body, styles.marker, { color: c.label2 }]}>{block.m}</Text>
              <RichText runs={block.li} style={[styles.body, { flex: 1 }]} />
            </View>
          );
        }
        return (
          <ScrollView key={i} horizontal>
            <View style={[styles.table, { borderColor: c.edge }]}>
              {block.tabla.map((row, r) => (
                <View key={r} style={[styles.row, r === 0 && { backgroundColor: c.fill }]}>
                  {row.map((cell, k) => (
                    <View key={k} style={[styles.cell, { borderColor: c.edge }]}>
                      <RichText runs={cell} style={[styles.cellText, r === 0 && styles.bold]} />
                    </View>
                  ))}
                </View>
              ))}
            </View>
          </ScrollView>
        );
      })}
    </View>
  );
});

const styles = StyleSheet.create({
  bold: { fontWeight: '700' },
  italic: { fontStyle: 'italic' },
  defined: { textDecorationLine: 'underline', textDecorationStyle: 'dotted' },
  body: { fontSize: 15, lineHeight: 23 },
  item: { flexDirection: 'row', gap: 8 },
  marker: { minWidth: 12 },
  table: { borderWidth: StyleSheet.hairlineWidth },
  row: { flexDirection: 'row' },
  cell: { width: 128, padding: 8, borderWidth: StyleSheet.hairlineWidth },
  cellText: { fontSize: 13, lineHeight: 18 },
});
