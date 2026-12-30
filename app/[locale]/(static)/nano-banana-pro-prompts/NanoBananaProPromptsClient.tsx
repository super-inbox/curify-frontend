"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";

import PromptCard from "./PromptCard";
import { nanoPromptsService } from "@/services/nanoPrompts";
import type { PromptCardData } from "@/lib/prompt-card";
import CategoriesSection from "@/app/[locale]/_components/NanoBananaPromptsTags";
import PopularTagRows from "./PopularTagRows";


type Pagination = {
  total: number;
  hasNextPage: boolean;
};

interface TagCategory {
  category: string;
  count: number;
}

interface Props {
  initialData: PromptCardData[] | null;
  error: string | null;
  staticCategories: TagCategory[];
  popularTagRows: { tag: string; prompts: PromptCardData[] }[];
}

function dedupeById(prompts: PromptCardData[]): PromptCardData[] {
  const seen = new Set<string | number>();
  return prompts.filter((p) => {
    if (seen.has(p.id)) return false;
    seen.add(p.id);
    return true;
  });
}

export default function NanoBananaProPromptsClient({
  initialData,
  error,
  staticCategories,
  popularTagRows,
}: Props) {
  const t = useTranslations("nanoGallery");

  const [allPrompts, setAllPrompts] = useState<PromptCardData[]>(
    dedupeById(initialData || [])
  );
  const [isLoading, setIsLoading] = useState(!initialData);
  const [displayedCount, setDisplayedCount] = useState(20);

  useEffect(() => {
    if (initialData || error) {
      setIsLoading(false);
      return;
    }

    async function loadData() {
      try {
        setIsLoading(true);
        const nanoPrompts =
          await nanoPromptsService.getMostPopularNanoPrompts();
        setAllPrompts(
          dedupeById(nanoPrompts.filter(
            (p) => p && typeof p.id === "number" && typeof p.title === "string"
          ))
        );
      } catch (err) {
        console.error("Error loading prompts:", err);
      } finally {
        setIsLoading(false);
      }
    }

    loadData();
  }, [initialData, error]);

  const categories = staticCategories;
  const [categoriesExpanded, setCategoriesExpanded] = useState(false);

  const prompts = useMemo(() => {
    return allPrompts.slice(0, displayedCount);
  }, [allPrompts, displayedCount]);

  const pagination = useMemo<Pagination>(() => {
    return {
      total: allPrompts.length,
      hasNextPage: displayedCount < allPrompts.length,
    };
  }, [allPrompts.length, displayedCount]);

  const loadMore = () => setDisplayedCount((prev) => prev + 20);

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-gray-500">{error}</p>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-b-2 border-indigo-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen px-4 py-4">
      <div className="mx-auto max-w-[1400px]">
        <header className="mb-10">
          <p className="mt-2 text-gray-600">
            {t.rich("description", {
              strong: (chunks) => <strong>{chunks}</strong>,
            })}
          </p>
        </header>

        <CategoriesSection categories={categories} currentTag="" />

        <PopularTagRows rows={popularTagRows} />

        {prompts.length === 0 ? (
          <EmptyState />
        ) : (
          <>
            <h2 className="mb-3 text-base font-semibold text-gray-900">
              Popular images
            </h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {prompts.map((prompt, i) => (
                <PromptCard deferImage={i >= 6} key={`${prompt.id}-${i}`} prompt={prompt} />
              ))}
            </div>

            {pagination.hasNextPage && (
              <div className="mt-8 text-center">
                <button
                  onClick={loadMore}
                  className="rounded-md bg-indigo-600 px-6 py-3 text-white"
                >
                  Load More
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="rounded-lg bg-white py-12 text-center shadow">
      <p className="text-gray-500">No prompts found</p>
    </div>
  );
}