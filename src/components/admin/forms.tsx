"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import clsx from "clsx";
import { Form } from "@/components/form";
import { Field, Input, Textarea, Select, inputClass } from "@/components/ui";
import {
  saveCategory,
  saveLevel,
  saveQuestion,
  saveTest,
  saveExercise,
  saveChallenge,
} from "@/lib/actions/admin";

type OptionItem = { label: string; is_correct: boolean };

export function OptionsEditor({ initial }: { initial?: OptionItem[] }) {
  const [options, setOptions] = useState<OptionItem[]>(
    initial && initial.length >= 2
      ? initial
      : [
          { label: "", is_correct: true },
          { label: "", is_correct: false },
          { label: "", is_correct: false },
          { label: "", is_correct: false },
        ],
  );

  return (
    <div>
      <p className="mb-1.5 text-sm font-semibold">Propositions de réponse</p>
      <p className="mb-2 text-xs text-ink-soft">Cochez le bouton radio qui correspond à la bonne réponse.</p>
      <div className="space-y-2">
        {options.map((opt, i) => (
          <div key={i} className="flex items-center gap-2">
            <input
              type="radio"
              name="__correct"
              checked={opt.is_correct}
              onChange={() => setOptions((list) => list.map((o, j) => ({ ...o, is_correct: j === i })))}
              className="h-4 w-4 accent-accent"
              aria-label={`Bonne réponse : proposition ${i + 1}`}
            />
            <input
              value={opt.label}
              onChange={(e) => setOptions((list) => list.map((o, j) => (j === i ? { ...o, label: e.target.value } : o)))}
              className={clsx(inputClass, "flex-1")}
              placeholder={`Proposition ${String.fromCharCode(65 + i)}`}
              maxLength={300}
            />
            <button
              type="button"
              onClick={() => setOptions((list) => (list.length > 2 ? list.filter((_, j) => j !== i) : list))}
              disabled={options.length <= 2}
              className="focus-ring rounded-md p-2 text-ink-soft hover:text-accent disabled:opacity-30"
              aria-label={`Supprimer la proposition ${i + 1}`}
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
      {options.length < 6 && (
        <button
          type="button"
          onClick={() => setOptions((list) => [...list, { label: "", is_correct: false }])}
          className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-ink-soft hover:text-ink"
        >
          <Plus className="h-3.5 w-3.5" /> Ajouter une proposition
        </button>
      )}
      <input type="hidden" name="options" value={JSON.stringify(options)} />
    </div>
  );
}

function ActiveCheck({ defaultChecked = true, label = "Actif / visible" }: { defaultChecked?: boolean; label?: string }) {
  return (
    <label className="flex items-center gap-2 text-sm font-medium">
      <input type="checkbox" name="is_active" defaultChecked={defaultChecked} className="h-4 w-4 accent-ink" />
      {label}
    </label>
  );
}

export function CategoryForm({
  category,
}: {
  category?: {
    id: string;
    name: string;
    description: string | null;
    icon: string | null;
    image_url: string | null;
    color: string;
    sort_order: number;
    is_active: boolean;
  };
}) {
  return (
    <Form action={saveCategory} submitLabel={category ? "Enregistrer la catégorie" : "Créer la catégorie"}>
      {category && <input type="hidden" name="id" value={category.id} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nom">
          <Input name="name" required maxLength={60} defaultValue={category?.name} placeholder="Histoire" />
        </Field>
        <Field label="Icône (emoji ou texte court)">
          <Input name="icon" maxLength={8} defaultValue={category?.icon ?? ""} placeholder="🏛️" />
        </Field>
        <Field label="Description" className="sm:col-span-2">
          <Textarea name="description" defaultValue={category?.description ?? ""} placeholder="Ce que regroupe ce thème." />
        </Field>
        <Field label="Visuel (URL)">
          <Input name="image_url" type="url" defaultValue={category?.image_url ?? ""} placeholder="https://…" />
        </Field>
        <Field label="Couleur d'accent">
          <Input name="color" type="color" defaultValue={category?.color ?? "#D9482B"} className="h-10 p-1" />
        </Field>
        <Field label="Ordre d'affichage">
          <Input name="sort_order" type="number" defaultValue={category?.sort_order ?? 0} />
        </Field>
        <div className="flex items-end pb-2">
          <ActiveCheck defaultChecked={category?.is_active ?? true} />
        </div>
      </div>
    </Form>
  );
}

export function LevelForm({
  level,
  levels,
}: {
  level?: {
    id: string;
    name: string;
    description: string | null;
    difficulty: number;
    question_count: number;
    pass_score: number;
    points_reward: number;
    reward_label: string | null;
    required_level_id: string | null;
    sort_order: number;
    is_active: boolean;
  };
  levels: { id: string; name: string }[];
}) {
  return (
    <Form action={saveLevel} submitLabel={level ? "Enregistrer le niveau" : "Créer le niveau"}>
      {level && <input type="hidden" name="id" value={level.id} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nom du niveau">
          <Input name="name" required maxLength={60} defaultValue={level?.name} placeholder="Les fondations" />
        </Field>
        <Field label="Difficulté (1 à 5)">
          <Select name="difficulty" defaultValue={level?.difficulty ?? 1}>
            {[1, 2, 3, 4, 5].map((n) => (
              <option key={n} value={n}>{n} — {["Novice", "Curieux", "Averti", "Érudit", "Encyclopédie"][n - 1]}</option>
            ))}
          </Select>
        </Field>
        <Field label="Description" className="sm:col-span-2">
          <Textarea name="description" defaultValue={level?.description ?? ""} placeholder="Objectif du niveau, thèmes abordés…" />
        </Field>
        <Field label="Nombre de questions par partie" hint="Les questions sont tirées au hasard dans le niveau.">
          <Input name="question_count" type="number" min={1} max={50} defaultValue={level?.question_count ?? 10} />
        </Field>
        <Field label="Seuil de réussite (%)">
          <Input name="pass_score" type="number" min={0} max={100} defaultValue={level?.pass_score ?? 70} />
        </Field>
        <Field label="Points de récompense">
          <Input name="points_reward" type="number" min={0} defaultValue={level?.points_reward ?? 50} />
        </Field>
        <Field label="Libellé de la récompense">
          <Input name="reward_label" maxLength={60} defaultValue={level?.reward_label ?? ""} placeholder="Badge Curieux" />
        </Field>
        <Field label="Condition de déblocage" hint="Le niveau choisi devra être réussi pour ouvrir celui-ci.">
          <Select name="required_level_id" defaultValue={level?.required_level_id ?? ""}>
            <option value="">Ouvert d&apos;emblée (aucune condition)</option>
            {levels.filter((l) => l.id !== level?.id).map((l) => (
              <option key={l.id} value={l.id}>Après « {l.name} »</option>
            ))}
          </Select>
        </Field>
        <Field label="Ordre d'affichage">
          <Input name="sort_order" type="number" defaultValue={level?.sort_order ?? 0} />
        </Field>
        <div className="flex items-end pb-2 sm:col-span-2">
          <ActiveCheck defaultChecked={level?.is_active ?? true} />
        </div>
      </div>
    </Form>
  );
}

export function QuestionForm({
  question,
  options,
  levels,
  categories,
}: {
  question?: {
    id: string;
    level_id: string;
    category_id: string | null;
    prompt: string;
    explanation: string | null;
    image_url: string | null;
    difficulty: number;
    is_active: boolean;
  };
  options?: OptionItem[];
  levels: { id: string; name: string }[];
  categories: { id: string; name: string }[];
}) {
  return (
    <Form action={saveQuestion} submitLabel={question ? "Enregistrer la question" : "Créer la question"} pendingLabel="Enregistrement…">
      {question && <input type="hidden" name="id" value={question.id} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Niveau">
          <Select name="level_id" required defaultValue={question?.level_id ?? ""}>
            <option value="" disabled>Choisir un niveau…</option>
            {levels.map((l) => (
              <option key={l.id} value={l.id}>{l.name}</option>
            ))}
          </Select>
        </Field>
        <Field label="Catégorie">
          <Select name="category_id" defaultValue={question?.category_id ?? ""}>
            <option value="">Sans catégorie</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </Select>
        </Field>
        <Field label="Question" className="sm:col-span-2">
          <Textarea name="prompt" required minLength={5} maxLength={1000} defaultValue={question?.prompt} placeholder="Quel fleuve traverse Paris ?" />
        </Field>
        <div className="sm:col-span-2">
          <OptionsEditor initial={options} />
        </div>
        <Field label="Explication" hint="Affichée dans la correction. Expliquez pourquoi la bonne réponse est correcte." className="sm:col-span-2">
          <Textarea name="explanation" maxLength={1500} defaultValue={question?.explanation ?? ""} />
        </Field>
        <Field label="Image (URL)" hint="Optionnel. Lien https vers une image.">
          <Input name="image_url" type="url" defaultValue={question?.image_url ?? ""} placeholder="https://…" />
        </Field>
        <Field label="Difficulté (1 à 5)">
          <Select name="difficulty" defaultValue={question?.difficulty ?? 1}>
            {[1, 2, 3, 4, 5].map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </Select>
        </Field>
        <div className="sm:col-span-2">
          <ActiveCheck defaultChecked={question?.is_active ?? true} label="Question active (visible dans les parties)" />
        </div>
      </div>
    </Form>
  );
}

export function TestForm({
  test,
}: {
  test?: {
    id: string;
    title: string;
    description: string | null;
    difficulty: number;
    duration_seconds: number;
    image_url: string | null;
    sort_order: number;
    is_active: boolean;
  };
}) {
  return (
    <Form action={saveTest} submitLabel={test ? "Enregistrer le test" : "Créer le test"}>
      {test && <input type="hidden" name="id" value={test.id} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Titre" className="sm:col-span-2">
          <Input name="title" required maxLength={100} defaultValue={test?.title} placeholder="Logique et suites" />
        </Field>
        <Field label="Description" className="sm:col-span-2">
          <Textarea name="description" defaultValue={test?.description ?? ""} />
        </Field>
        <Field label="Difficulté (1 à 5)">
          <Select name="difficulty" defaultValue={test?.difficulty ?? 1}>
            {[1, 2, 3, 4, 5].map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </Select>
        </Field>
        <Field label="Durée (secondes)" hint="60 à 7200. Ex. 900 = 15 minutes.">
          <Input name="duration_seconds" type="number" min={60} max={7200} defaultValue={test?.duration_seconds ?? 300} />
        </Field>
        <Field label="Image (URL)">
          <Input name="image_url" type="url" defaultValue={test?.image_url ?? ""} />
        </Field>
        <Field label="Ordre d'affichage">
          <Input name="sort_order" type="number" defaultValue={test?.sort_order ?? 0} />
        </Field>
        <div className="sm:col-span-2">
          <ActiveCheck defaultChecked={test?.is_active ?? true} label="Test actif (visible par les joueurs)" />
        </div>
      </div>
    </Form>
  );
}

export function ExerciseForm({
  testId,
  exercise,
  options,
}: {
  testId: string;
  exercise?: {
    id: string;
    prompt: string;
    explanation: string | null;
    image_url: string | null;
    points: number;
    sort_order: number;
  };
  options?: OptionItem[];
}) {
  return (
    <Form action={saveExercise} submitLabel={exercise ? "Enregistrer l'exercice" : "Ajouter l'exercice"}>
      <input type="hidden" name="test_id" value={testId} />
      {exercise && <input type="hidden" name="id" value={exercise.id} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Énoncé" className="sm:col-span-2">
          <Textarea name="prompt" required minLength={5} maxLength={1000} defaultValue={exercise?.prompt} placeholder="2, 4, 8, 16, … Quel est le nombre suivant ?" />
        </Field>
        <div className="sm:col-span-2">
          <OptionsEditor initial={options} />
        </div>
        <Field label="Explication" className="sm:col-span-2">
          <Textarea name="explanation" maxLength={1500} defaultValue={exercise?.explanation ?? ""} />
        </Field>
        <Field label="Points">
          <Input name="points" type="number" min={1} defaultValue={exercise?.points ?? 10} />
        </Field>
        <Field label="Ordre d'affichage">
          <Input name="sort_order" type="number" defaultValue={exercise?.sort_order ?? 0} />
        </Field>
        <Field label="Image (URL)" className="sm:col-span-2">
          <Input name="image_url" type="url" defaultValue={exercise?.image_url ?? ""} />
        </Field>
      </div>
    </Form>
  );
}

export function ChallengeForm({
  challenge,
  levels,
  categories,
  defaultDay,
}: {
  challenge?: {
    id: string;
    day: string;
    title: string;
    description: string | null;
    level_id: string | null;
    category_id: string | null;
    question_count: number;
    points_reward: number;
    is_active: boolean;
  };
  levels: { id: string; name: string }[];
  categories: { id: string; name: string }[];
  defaultDay?: string;
}) {
  return (
    <Form action={saveChallenge} submitLabel={challenge ? "Enregistrer le défi" : "Créer le défi"}>
      {challenge && <input type="hidden" name="id" value={challenge.id} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Date">
          <Input name="day" type="date" required defaultValue={challenge?.day ?? defaultDay} />
        </Field>
        <Field label="Titre">
          <Input name="title" required maxLength={100} defaultValue={challenge?.title} placeholder="Défi du jour" />
        </Field>
        <Field label="Description" className="sm:col-span-2">
          <Textarea name="description" defaultValue={challenge?.description ?? ""} />
        </Field>
        <Field label="Niveau source" hint="Optionnel : limite le tirage aux questions de ce niveau.">
          <Select name="level_id" defaultValue={challenge?.level_id ?? ""}>
            <option value="">Tous les niveaux</option>
            {levels.map((l) => (
              <option key={l.id} value={l.id}>{l.name}</option>
            ))}
          </Select>
        </Field>
        <Field label="Catégorie source">
          <Select name="category_id" defaultValue={challenge?.category_id ?? ""}>
            <option value="">Toutes les catégories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </Select>
        </Field>
        <Field label="Nombre de questions">
          <Input name="question_count" type="number" min={1} max={30} defaultValue={challenge?.question_count ?? 5} />
        </Field>
        <Field label="Points bonus">
          <Input name="points_reward" type="number" min={0} defaultValue={challenge?.points_reward ?? 30} />
        </Field>
        <div className="sm:col-span-2">
          <ActiveCheck defaultChecked={challenge?.is_active ?? true} />
        </div>
      </div>
    </Form>
  );
}
