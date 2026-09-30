Modal over a 50% black overlay for focused confirmation or short forms.
```jsx
<Dialog open={open} onOpenChange={setOpen} title="Excluir relatório?" description="Esta ação não pode ser desfeita." footer={<><Button variant="outline">Cancelar</Button><Button variant="destructive">Excluir</Button></>} />
```