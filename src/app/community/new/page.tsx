import type { Metadata } from "next";
import { Form, Input, Select, Textarea } from "@/components/form";
import { PageHeader } from "@/components/ui";
import { publishThread } from "@/server/actions/community";
import { requireUser } from "@/server/auth";

export const metadata: Metadata = { title: "Write a post" };
export default async function NewPost() {
  await requireUser("/community/new");
  return (
    <div className="wrap max-w-3xl">
      <PageHeader title="Write a post" lead="Share a lesson or start a discussion. To post a view on a specific chart, use market analysis instead." />
      <Form action={publishThread} submit="Publish post">
        <Select name="kind" label="Type" options={[{ value: "discussion", label: "Discussion: ask or share" }, { value: "education", label: "Educational post: teach something" }]} />
        <Input name="title" label="Title" maxLength={120} />
        <Textarea name="body" label="Post" rows={12} maxLength={8000} hint="Leave a blank line between paragraphs." />
        <Input type="file" name="image" label="Image" optional accept="image/png,image/jpeg,image/webp" hint="PNG, JPEG or WebP, up to 3 MB." />
      </Form>
    </div>
  );
}
