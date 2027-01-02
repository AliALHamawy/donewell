import TaskHeading from "@/components/myComponents/TaskHeading";
import TasksSection from "@/components/myComponents/TasksSection";

interface SectionOfTasksProps {
    folderId?: string;
}

const SectionOfTasks = ({ folderId }: SectionOfTasksProps) => {
    return (
        <>
            <TaskHeading
                title="MY TASKS"
                subtitle="What needs doing?"
                description="One clear list for a focused day."
            />
            <TasksSection folderId={folderId} />
        </>
    );
};

export default SectionOfTasks;