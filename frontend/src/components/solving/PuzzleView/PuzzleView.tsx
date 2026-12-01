import puzzles from "@/services/puzzleService";
import {
  GameStatus as Status,
  type GameStatus as StatusType,
  type GuessResult,
  type Word,
  GameStatus,
} from "@/types";
import axios from "axios";
import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router";
import { Grid } from "../Grid";
import { areSetsEqual } from "@/utils/utils";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { MAX_MISTAKES, NOT_FOUND, UNPROCESSABLE_ENTITY } from "@/constants";
import { SolvedGroups } from "../SolvedGroup";
import { EntityNotFound } from "@/components/utility";

export function PuzzleView() {
  const { id } = useParams();
  const [isNotFound, setIsNotFound] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const [words, setWords] = useState<Word[]>([]);
  const wordsById = useMemo(
    () => Object.fromEntries(words.map(({ id, text }) => [id, text])),
    [words]
  );

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [guessHistory, setGuessHistory] = useLocalStorage<GuessResult[]>("history", []);
  const [mistakeCount, setMistakeCount] = useLocalStorage("mistakeCount", 0);

  const correctlyGuessed = useMemo(
    () =>
      guessHistory
        .filter((guess) => guess.correct && guess.group !== null)
        .map((guess) => guess.group!),
    [guessHistory]
  );

  const alreadyTried = useMemo(() => {
    return guessHistory.some((guess) => areSetsEqual(guess.selectedIds, selectedIds));
  }, [guessHistory, selectedIds]);

  useEffect(() => {
    setIsLoading(true);
    setIsNotFound(false);

    if (!id) {
      setIsLoading(false);
      setIsNotFound(true);
      return;
    }

    const fetchPuzzle = async () => {
      try {
        const response = await puzzles.get(id);
        setWords(response.data.words);
      } catch (e) {
        if (axios.isAxiosError(e)) {
          if (
            e.response?.status === NOT_FOUND ||
            e.response?.status === UNPROCESSABLE_ENTITY
          ) {
            setIsNotFound(true);
          }
          console.log(e);
        }
      } finally {
        setIsLoading(false);
      }
    };

    fetchPuzzle();
  }, [id]);

  const remainingWords = useMemo(() => {
    const alreadyGuessedIds = new Set(
      correctlyGuessed.flatMap((guess) => [...guess.words])
    );

    return words.filter(({ id }) => !alreadyGuessedIds.has(id));
  }, [words, correctlyGuessed]);

  const solvedGroups = useMemo(
    () =>
      correctlyGuessed.map((group) => ({
        title: group.title,
        words: [...group.words].map((id) => ({
          id,
          text: wordsById[id],
        })),
      })),
    [correctlyGuessed, wordsById]
  );

  const gameStatus: StatusType =
    remainingWords.length === 0
      ? Status.SOLVED
      : mistakeCount >= MAX_MISTAKES
        ? Status.UNSOLVED
        : Status.PLAYING;

  const guessGroup = async () => {
    if (alreadyTried) {
      console.log("Already tried this combination."); // [add] display message
      return;
    }

    try {
      const response = await puzzles.guessGroup(id!, selectedIds);
      const group = response.data.group
        ? { ...response.data.group, words: new Set(response.data.group.words) }
        : null;

      setGuessHistory((prev) => [...prev, { ...response.data, selectedIds, group }]);
      setSelectedIds((prev) => (response.data.correct ? new Set() : prev));
      setMistakeCount((prev) => (response.data.correct ? prev : prev + 1));
    } catch (e) {
      console.log(e); // [add] handle server errors
    }
  };

  if (isLoading) {
    return <p>loading</p>;
  }

  if (isNotFound) {
    return <EntityNotFound />;
  }

  return (
    <>
      <SolvedGroups groups={solvedGroups} />
      <Grid
        words={remainingWords}
        selectedIds={selectedIds}
        onSelectionChange={setSelectedIds}
      />
      <button
        disabled={
          selectedIds.size !== 4 || alreadyTried || gameStatus !== GameStatus.PLAYING
        }
        onClick={guessGroup}
      >
        submit
      </button>
      {alreadyTried && <p>already tried this combo.</p>}
      <p>tries left: {MAX_MISTAKES - mistakeCount}</p>
      <p>status {gameStatus} </p>
    </>
  );
}
