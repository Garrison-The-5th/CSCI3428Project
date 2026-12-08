/**
 * Sentence Builder Game
 *
 * Author: Liam Jay
 *
 * The player sees a Mi'kmaq sentence with one word missing and picks the
 * missing word from 3 choices (only one is correct). The English translation
 * stays in the data as a reference but is never shown to the player.
 * Tapping a choice plays its audio when a clip exists.
 */

import {
  BackgroundImage,
  Button,
  Group,
  Paper,
  Progress,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { useMemo, useState } from "react";

import { Bilingual } from "@/components/Bilingual";
import MatchingGameBackground from "@/assets/images/items/MatchingGameBackground.jpeg";
import { ScoreBeads } from "@/pages/matching-game/ScoreBeads";
import { audioFor, SENTENCES, WORDS, type Word } from "./sentence-data";

const CHOICES = 3;

// Fisher-Yates; `sort(() => Math.random() - 0.5)` is biased
const shuffle = <T,>(items: T[]) => {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};

const play = (src: string) => void new Audio(src).play().catch(() => {});

const newOrder = () => shuffle(SENTENCES);

/** Hide one word of the sentence and build the shuffled choices (1 correct + distractors) */
const makePuzzle = (tiles: Word[]) => {
  const blank = Math.floor(Math.random() * tiles.length);
  const answer = tiles[blank];
  const distractors = shuffle(
    WORDS.filter((w) => w.mikmaq !== answer.mikmaq),
  ).slice(0, CHOICES - 1);
  return { blank, answer, choices: shuffle([answer, ...distractors]) };
};

const slotStyle = {
  height: "auto",
  minHeight: 44,
  padding: "6px 18px",
  fontSize: "1.1rem",
  whiteSpace: "normal",
} as const;

export function SentenceBuilderGame() {
  const [order, setOrder] = useState(newOrder);
  const [round, setRound] = useState(0);
  const [picked, setPicked] = useState<string[]>([]); // wrong choices already tried this round
  const [result, setResult] = useState<"correct" | "wrong" | null>(null);
  const [score, setScore] = useState(0);

  const finished = round >= order.length;
  const sentence = order[Math.min(round, order.length - 1)];

  const puzzle = useMemo(() => makePuzzle(sentence.tiles), [sentence]);

  const choose = (word: Word) => {
    const audio = audioFor(word);
    if (audio) play(audio);
    if (word.mikmaq === puzzle.answer.mikmaq) {
      setResult("correct");
      if (picked.length === 0) setScore(score + 1);
    } else {
      setPicked([...picked, word.mikmaq]);
      setResult("wrong");
    }
  };

  const next = () => {
    setRound(round + 1);
    setPicked([]);
    setResult(null);
  };

  const start = () => {
    setOrder(newOrder());
    setRound(0);
    setScore(0);
    setPicked([]);
    setResult(null);
  };

  return (
    <BackgroundImage
      h="var(--app-height)"
      src={MatchingGameBackground}
      p={{ base: "xs", sm: "md", md: "xl" }}
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        overflowY: "auto",
      }}
    >
      <Paper
        bg="color-mix(in srgb, var(--mantine-color-body) 90%, transparent)"
        w={{ base: "100%", md: 1000 }}
        maw="100%"
        mah="100%"
        p={{ base: "sm", md: "lg" }}
        radius="xl"
        shadow="xl"
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          overflowY: "auto",
        }}
      >
        <Stack gap="sm" align="center">
          <Title order={2}>
            <Bilingual mikmaq="Klusuaqn Nasmisko'tasikl" english="Sentence Builder" />
          </Title>
          <Group w="100%" gap="sm" wrap="nowrap">
            <Progress
              flex={1}
              size="sm"
              radius="xl"
              color="bead.6"
              value={(Math.min(round, order.length) / order.length) * 100}
              aria-label="Progress"
            />
            <Text size="sm" c="dimmed">
              {Math.min(round + 1, order.length)} / {order.length}
            </Text>
          </Group>

          {finished ? (
            <Stack align="center" gap="md" py="md" data-cy="sentence-finished">
              <Title order={2}>
                You built {score} of {order.length} sentences!
              </Title>
              <ScoreBeads score={score} />
              <Button size="lg" onClick={start}>
                <Bilingual mikmaq="Mila'si Ap" english="Play again" />
              </Button>
            </Stack>
          ) : (
            <>
              <Text size="sm" c="dimmed">
                Pick the missing word:
              </Text>

              {/* Sentence with one word missing */}
              <Paper withBorder w="100%" mih={80} p="sm" radius="lg" bg="var(--mantine-color-body)">
                <Group
                  mih={56}
                  gap="xs"
                  justify="center"
                  data-cy="sentence-answer"
                >
                  {sentence.tiles.map((t, i) =>
                    i === puzzle.blank ? (
                      <Button
                        key={i}
                        radius="xl"
                        variant={result === "correct" ? "filled" : "outline"}
                        color={result === "correct" ? "green" : undefined}
                        style={{
                          ...slotStyle,
                          minWidth: 90,
                          borderStyle: "dashed",
                        }}
                        data-cy="sentence-blank"
                      >
                        {result === "correct" ? t.mikmaq : "?"}
                      </Button>
                    ) : (
                      <Button
                        key={i}
                        radius="xl"
                        variant="filled"
                        style={slotStyle}
                      >
                        {t.mikmaq}
                      </Button>
                    ),
                  )}
                </Group>
              </Paper>

              {/* The 3 choices, only one correct */}
              <Group mih={56} gap="xs" justify="center" data-cy="sentence-bank">
                {puzzle.choices.map((w) => (
                  <Button
                    key={w.mikmaq}
                    radius="xl"
                    variant="default"
                    style={slotStyle}
                    disabled={result === "correct" || picked.includes(w.mikmaq)}
                    onClick={() => choose(w)}
                  >
                    {w.mikmaq}
                  </Button>
                ))}
              </Group>

              <Group justify="center" gap="sm" mih={36}>
                {result === "correct" && (
                  <Button onClick={next}>
                    {round + 1 >= order.length ? (
                      "Finish"
                    ) : (
                      <Bilingual mikmaq="Piluey" english="Next" />
                    )}
                  </Button>
                )}
                <Text
                  c={result === "correct" ? "green.8" : "red.7"}
                  fw={700}
                  aria-live="polite"
                >
                  {result === "correct" && "Kelu'lk tela'teken!"}
                  {result === "wrong" && "Me' mna'q!"}
                </Text>
              </Group>

              {score > 0 && <ScoreBeads score={score} />}
            </>
          )}
        </Stack>
      </Paper>
    </BackgroundImage>
  );
}
